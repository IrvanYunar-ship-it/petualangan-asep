import { AudioEngine } from '../engine/AudioEngine';
import { Camera } from '../engine/Camera';
import { Transition } from '../engine/Transition';
import {
  BattleSheetId,
  BattleVfxState,
  BgmTrack,
  CgId,
  CutsceneActor,
  Direction,
  DroppedPropKind,
  EndingId,
  InputState,
  StoryFlags
} from '../types';
import { AssetManager } from './AssetManager';
import { BATTLE_SHEET_META } from './battleSheetMeta';
import { DialogueManager } from './DialogueManager';
import {
  ARENA_MAX_X,
  ARENA_MIN_X,
  ASEP_MAX_HP,
  COMBO,
  DASH_TIME,
  DuelFx,
  DuelInput,
  DuelSystem,
  ELITE_GUARD_MAX_HP,
  PARRY_ACTIVE,
  P3_COMBO,
  BRAMA_CRITICAL_HP,
  BRAMA_MAX_HP,
  BRAMA_P3_MAX_HP,
  BRAMA_PHASE_BREAK_HP,
  RESOLVE_MAX,
  RIPOSTE_TIME,
  SKILL1_TIME,
  SKILL2_TIME,
  ULT_TIME
} from './DuelSystem';
import {
  CreatorCrawlBlock,
  ENDING_A_CREATOR_CRAWL,
  ENDING_B_CREATOR_CRAWL,
  ENDING_C_CREATOR_CRAWL,
  ENDING_D_CREATOR_CRAWL,
  getBattleFinalChoiceLines,
  getBattleIntroLines,
  getBattleUnmaskLines,
  getDefeatLines,
  getEndingABalairungLines,
  getEndingADepartSubtitles,
  getEndingAHillLines,
  getEndingBClashLines,
  getEndingBPhase3WakeLines,
  getEndingBSurniDeathLines,
  getEndingCArrestLines,
  getEndingCDawnFormalLines,
  getEndingCDawnRomanceLines,
  getEndingCEmbraceLines,
  getEndingCKissCgLines,
  getEndingCKissLines,
  getEndingCExposeLines,
  getEndingCReliefLines,
  getEndingCScubaCooldownLines,
  getEndingDDuelIntroLines,
  getEndingDFailLines,
  getEndingDHumiliationLines,
  getEndingDIntroLines,
  getEndingDQteVictoryLines,
  getEndingDStandoffLines,
  getKoridorGuardVictoryLines
} from './storyData';

// Ending C "Cat Scuba" dance: dimensions & timing come from the sprite manifest
// (single source of truth) so gameplay never hardcodes frame counts or sizes.
const SCUBA_ASEP_META = BATTLE_SHEET_META['asep_scuba_dance'];
const SCUBA_SURNI_META = BATTLE_SHEET_META['surni_scuba_dance'];
const SCUBA_BUBBLE_META = BATTLE_SHEET_META['cat_scuba_bubble'];
const SCUBA_BPM = SCUBA_ASEP_META.bpm ?? 130;

export interface DuelHudElements {
  root: HTMLElement;
  asepHpFill: HTMLElement;
  resolveFill: HTMLElement;
  resolveLabel: HTMLElement;
  bramaHpFill: HTMLElement;
  enemyName: HTMLElement;
  phaseMark: HTMLElement;
  phaseLabel: HTMLElement;
  banner: HTMLElement;
  clashMeter: HTMLElement;
  clashFill: HTMLElement;
  clashLabel: HTMLElement;
  clashHint: HTMLElement;
  defeatPanel: HTMLElement;
  retryButton: HTMLButtonElement;
  acceptButton: HTMLButtonElement;
  parryButton: HTMLButtonElement;
  ultButton: HTMLButtonElement;
}

export interface CutInElements {
  overlay: HTMLElement;
  portrait: HTMLImageElement;
  title: HTMLElement;
  shout: HTMLElement;
}

export interface CgElements {
  overlay: HTMLElement;
  imgA: HTMLImageElement;
  imgB: HTMLImageElement;
}

export interface EndingCrawlElements {
  overlay: HTMLElement;
  track: HTMLElement;
  hint: HTMLElement;
  continueHint: HTMLElement;
}

export interface EndingAHugElements {
  overlay: HTMLElement;
  img: HTMLImageElement;
  subtitle: HTMLElement;
  speaker: HTMLElement;
  text: HTMLElement;
}

export interface BattleElements {
  duel: DuelHudElements;
  cutin: CutInElements;
  cg: CgElements;
  finalClashPrompt: HTMLElement;
  finalClashButton: HTMLButtonElement;
  endingCrawl: EndingCrawlElements;
  endingAHug: EndingAHugElements;
}

type BattlePhase =
  | 'idle'
  | 'approach'
  | 'draw_sword'
  | 'intro_dialogue'
  | 'fight_banner'
  | 'fight'
  | 'cutin_ult'
  | 'cutin_boss_ult'
  | 'cutin_helm'
  | 'unmask_act'
  | 'unmask_dialogue'
  | 'phase2_banner'
  | 'phase3_banner'
  | 'skirmish_victory_collapse'
  | 'skirmish_victory_dialogue'
  | 'climax'
  | 'final_choice_dialogue'
  | 'defeat_wait'
  | 'defeat_panel'
  | 'defeat_dialogue'
  | 'ending_a_drop_golok'
  | 'ending_a_balairung'
  | 'ending_a_depart'
  | 'ending_a_cg'
  | 'ending_a_hill_dialogue'
  | 'ending_a_hill_accept'
  | 'ending_a_storm_beat'
  | 'ending_a_cinematic_crawl'
  | 'ending_b_clash_dialogue'
  | 'ending_b_strike'
  | 'ending_b_tragedy_cg'
  | 'ending_b_collapse'
  | 'ending_b_kneel'
  | 'ending_b_surni_dialogue'
  | 'ending_b_brama_wake'
  | 'ending_b_asep_counter'
  | 'ending_b_phase3_dialogue'
  | 'ending_b_berserk_cg'
  | 'ending_b_finisher_prompt'
  | 'ending_b_mutual_kill'
  | 'ending_b_cinematic_crawl'
  | 'ending_c_expose_dialogue'
  | 'ending_c_arrest'
  | 'ending_c_arrest_cg'
  | 'ending_c_relief'
  | 'ending_c_scuba_dance'
  | 'ending_c_cg'
  | 'ending_c_dawn_romance'
  | 'ending_c_kiss_cg'
  | 'ending_c_cinematic_crawl'
  | 'ending_d_breach'
  | 'ending_d_intro_dialogue'
  | 'ending_d_qte'
  | 'ending_d_qte_slash'
  | 'ending_d_qte_dialogue'
  | 'ending_d_duel_intro'
  | 'ending_d_duel'
  | 'ending_d_duel_action'
  | 'ending_d_duel_helm_cutin'
  | 'ending_d_duel_finisher_pause'
  | 'ending_d_standoff_cg'
  | 'ending_d_betrayal'
  | 'ending_d_stomp_flash'
  | 'ending_d_stomp_cg'
  | 'ending_d_humiliation'
  | 'ending_d_blackout'
  | 'ending_d_death_wait'
  | 'ending_d_gameover'
  | 'ending_d_cinematic_crawl';

export interface BattleCallbacks {
  onEnterCinematic: () => void;
  onEnterEndingMode: () => void;
  onEndingComplete: (ending: EndingId) => void;
  onDuelActiveChange: (active: boolean) => void;
  onCgShown?: (cgId: CgId) => void;
  onReturnToTitle?: () => void;
  /** Swaps the rendered stage background (e.g. Teras Fajar) during Ending C dawn without touching PixelRenderer. */
  onSetStageLocation?: (locationId: 'teras_fajar' | null) => void;
}

interface CutInSpec {
  cg: CgId;
  title: string;
  shout: string;
  side: 'left' | 'right';
  theme: 'azure' | 'gold' | 'crimson';
  /** Optional snappy presentation mode: fighter super-freeze or boss super-freeze. */
  mood?: 'freeze' | 'boss';
}

const SURNI_X = 645;
const SURNI_CLIMAX_X = 580;
const SURNI_P3_X = 630;
const FINAL_ASEP_X = 415;
const FINAL_BRAMA_X = 468;
const FINAL_BRAMA_KNEEL_X = 498;
const BALAIRUNG_FLOOR_Y = 230;
const CUTIN_SPECIAL_TIME = 0.85;
const CUTIN_BOSS_TIME = 0.85;
const CUTIN_HELM_TIME = 3.45;
const APPROACH_TIME = 1.35;
const DRAW_SWORD_TIME = 0.65;
const UNMASK_ACT_TIME = 1.45;
const CLIMAX_CHARGE_TIME = 1.35;
const CLIMAX_TOTAL_TIME = 3.4;
const DEFEAT_WAIT_TIME = 1.6;
const ENDING_A_DROP_GOLOK_TIME = 1.15;
const ENDING_A_STORM_BEAT_TIME = 2.2;
const ENDING_A_HILL_ACCEPT_TIME = 1.35;
const ENDING_A_DEPART_TIME = 12.2;
const ENDING_B_STRIKE_TIME = 2.45;
const ENDING_B_COLLAPSE_TIME = 1.35;
const ENDING_B_KNEEL_TIME = 1.95;
const ENDING_B_BRAMA_WAKE_TIME = 2.15;
const ENDING_B_ASEP_COUNTER_TIME = 1.25;
const ENDING_B_MUTUAL_KILL_TIME = 13.4;
const ENDING_B_BERSERK_CG_TIME = 4.2;
const ENDING_C_ARREST_TIME = 5.6;
// Ending C arrest staging (tight trio shot on Brama):
const ARREST_RETREAT_SEC = 0.8;
const ARREST_DUO_HOLD_SEC = 0.25;
const ARREST_DUO_FLINCH_SEC = 0.5;
const ARREST_DUO_FADE_START = 1.2;
const ARREST_DUO_FADE_END = 2.8;
const ARREST_MARCH_SEC = 0.8;
const ARREST_MARCH_END = ARREST_RETREAT_SEC + ARREST_MARCH_SEC;
const ARREST_SPREAD = 40;
const ARREST_GRAB_SPREAD = 34;
const ARREST_SHACKLE_T = 2.2;
const ARREST_CROUCH_T = 2.55;
const ARREST_SHOVE_END = 2.9;
const ARREST_CROUCH_END = 3.2;
const ARREST_WINDUP_T = 3.0;
const ARREST_THRUST_T = 3.7;
const ARREST_THRUST_END = 4.3;
const DAWN_ROMANCE_SEC = 6.5;
const KISS_INTRO_SEC = 2.4;
const KISS_INTRO_FRAMES = 5;
const KISS_HOLD_SEC = 2.6;
const ENDING_A_CRAWL_DURATION = 58.0;
const ENDING_B_CRAWL_DURATION = 58.0;
const ENDING_C_CRAWL_DURATION = 54.0;
const ENDING_D_CRAWL_DURATION = 58.0;
const ENDING_D_BREACH_TIME = 1.55;
const ENDING_D_QTE_SLASH_TIME = 0.55;
const ENDING_D_DUEL_ACTION_TIME = 0.62;
const ENDING_D_FINISHER_PAUSE_TIME = 1.15;
const ENDING_D_HELM_CUTIN_TIME = 1.85;
const ENDING_D_BETRAYAL_TIME = 4.8;
const ENDING_D_STOMP_CG_TIME = 4.2;
const ENDING_D_BLACKOUT_TIME = 7.6;
const ENDING_D_DEATH_WAIT_TIME = 1.4;
const ENDING_D_MASH_START = 0.45;
const ENDING_D_MASH_TAP_GAIN = 0.18;
const ENDING_D_MASH_HOLD_GAIN = 0.5;
const ENDING_D_MASH_DECAY = 0.04;
const CG_TIME = 7.5;
const SURNI_TRAGEDY_CG_TIME = 4.8;
const INPUT_BUFFER_WINDOW = 0.26;

interface QtePrompt {
  kind: 'attack' | 'parry' | 'dash';
  label: string;
  keyHint: string;
  window: number;
}

const ENDING_D_QTE: readonly QtePrompt[] = [
  { kind: 'attack', label: 'TEBAS!', keyHint: '[J / SPASI / TAP TEBAS]', window: 2.0 },
  { kind: 'parry', label: 'TANGKIS!', keyHint: '[K / SHIFT / TAP TANGKIS]', window: 1.8 },
  { kind: 'dash', label: 'MENGHINDAR!', keyHint: '[L / C / TAP DASH]', window: 1.7 },
  { kind: 'attack', label: 'TEBAS!', keyHint: '[J / SPASI / TAP TEBAS]', window: 1.5 }
];

interface EndingDDuelMoment {
  kind: 'parry' | 'dash' | 'attack' | 'mash';
  label: string;
  keyHint: string;
  window: number;
  bramaSheet:
    | 'brama_wedding_arrogant'
    | 'brama_wedding_crown_clash'
    | 'brama_wedding_rabid'
    | 'brama_wedding_kneel_stagger';
  asepSheet: 'asep_wedding_guard' | 'asep_wedding_rush' | 'asep_wedding_multipary' | 'asep_wedding_clash';
  asepStart?: number;
  asepSpan?: number;
  bramaStart?: number;
  bramaSpan?: number;
  successText: string;
  /** Mash beat success cleaves the bridal crown and fires the crown-split cut-in. */
  crownSplit?: boolean;
  /** Final counter-finisher beat, which drops Brama and eases into a dramatic pause. */
  finisher?: boolean;
}

const ENDING_D_DUEL_MOMENTS: readonly EndingDDuelMoment[] = [
  // Beat 1 — Asep's reckless leap against Brama's contemptuous one-hand answer.
  {
    kind: 'attack',
    label: 'TERJANG!',
    keyHint: '[J / SPASI / TAP TEBAS]',
    window: 1.9,
    bramaSheet: 'brama_wedding_arrogant',
    asepSheet: 'asep_wedding_rush',
    asepStart: 0,
    asepSpan: 8,
    bramaStart: 0,
    bramaSpan: 5,
    successText: 'TERJANG NEKAT!'
  },
  // Beat 2 — Asep eats the arrogant counter and snaps a desperate parry.
  {
    kind: 'parry',
    label: 'TANGKIS!',
    keyHint: '[K / SHIFT / TAP TANGKIS]',
    window: 1.8,
    bramaSheet: 'brama_wedding_arrogant',
    asepSheet: 'asep_wedding_multipary',
    asepStart: 0,
    asepSpan: 4,
    bramaStart: 3,
    bramaSpan: 5,
    successText: 'TANGKISAN NEKAT!'
  },
  // Beat 3 — A second bull-rush answers the elegant sabetan.
  {
    kind: 'attack',
    label: 'TERJANG LAGI!',
    keyHint: '[J / SPASI / TAP TEBAS]',
    window: 1.7,
    bramaSheet: 'brama_wedding_arrogant',
    asepSheet: 'asep_wedding_rush',
    asepStart: 0,
    asepSpan: 8,
    bramaStart: 2,
    bramaSpan: 6,
    successText: 'NEKAT MENEMBUS!'
  },
  // Beat 4 — Mash/tap beam lock. Win the shove and the Jamang crown splits.
  {
    kind: 'mash',
    label: 'ADU DORONG!',
    keyHint: '[J / SPASI / TAP TEBAS KERAS!]',
    window: 3.0,
    bramaSheet: 'brama_wedding_crown_clash',
    asepSheet: 'asep_wedding_clash',
    crownSplit: true,
    successText: 'MAHKOTA TERBELAH!'
  },
  // Beat 5-6 — The rabid multi-parry, each window shorter than the last.
  {
    kind: 'parry',
    label: 'TANGKIS!',
    keyHint: '[K / SHIFT / TAP TANGKIS]',
    window: 1.7,
    bramaSheet: 'brama_wedding_rabid',
    asepSheet: 'asep_wedding_multipary',
    asepStart: 0,
    asepSpan: 3,
    bramaStart: 0,
    bramaSpan: 4,
    successText: 'TANGKIS PERTAMA!'
  },
  {
    kind: 'parry',
    label: 'TANGKIS LAGI!',
    keyHint: '[K / SHIFT / TAP TANGKIS]',
    window: 1.5,
    bramaSheet: 'brama_wedding_rabid',
    asepSheet: 'asep_wedding_multipary',
    asepStart: 2,
    asepSpan: 3,
    bramaStart: 2,
    bramaSpan: 4,
    successText: 'TANGKIS KEDUA!'
  },
  // Beat 7 — Heavy counter-finisher. After this comes the dramatic pause.
  {
    kind: 'attack',
    label: 'BALAS!',
    keyHint: '[J / SPASI / TAP TEBAS]',
    window: 1.6,
    bramaSheet: 'brama_wedding_rabid',
    asepSheet: 'asep_wedding_multipary',
    asepStart: 4,
    asepSpan: 4,
    bramaStart: 0,
    bramaSpan: 8,
    successText: 'BALASAN TELAK!',
    finisher: true
  }
];

/**
 * Orchestrates the Balairung real-time duel (2 phases), Battle Cut-Ins, the narrative
 * defeat option, the Absolute Cinema climax, and both Sad Endings with full-screen CGs.
 */
export class BattleController {
  private readonly dialogue: DialogueManager;
  private readonly camera: Camera;
  private readonly transition: Transition;
  private readonly audio: AudioEngine;
  private readonly assets: AssetManager;
  private readonly els: BattleElements;
  private readonly callbacks: BattleCallbacks;
  private readonly duel: DuelSystem;

  private phase: BattlePhase = 'idle';
  private phaseTimer = 0;
  private hitStopTimer = 0;
  /** Brief Phase 3 CLASH slow-mo countdown (seconds). */
  private clashSlowMoTimer = 0;
  /** Re-show cadence for the CLASH prompt while the steel-lock window is open. */
  private clashPromptTimer = 0;
  private bannerTimer = 0;
  private elapsed = 0;
  private afterimageAccum = 0;
  private skidDustAccum = 0;
  private cutsceneDustAccum = 0;

  private flags!: StoryFlags;
  private duelMode: 'boss' | 'skirmish' = 'boss';
  private onSkirmishComplete: ((finalPlayerX: number) => void) | null = null;
  private skirmishCollapseDustDone = false;
  private skirmishFromEnemyX = 755;
  private checkpointPhase: 1 | 2 = 1;
  private approachFromX = 300;

  private cgShown = false;
  private drawSwordSfxPlayed = false;
  private climaxFromAsep = 0;
  private climaxFromBrama = 0;
  private climaxClashed = false;
  private climaxSwordDropped = false;
  private climaxBramaLandingDone = false;
  private climaxSurniFromX = SURNI_X;
  private unmaskFromX = 515;
  private unmaskRoarBurstDone = false;
  private defeatGolokDropped = false;
  private defeatLandingDustDone = false;
  private defeatFromBramaX = 515;
  private departFromAsepX = FINAL_ASEP_X;
  private departFromSurniX = SURNI_CLIMAX_X;
  private departFromBramaX = FINAL_BRAMA_KNEEL_X;
  private departAsepStartX = FINAL_ASEP_X;
  private departAsepPauseX = FINAL_ASEP_X - 125;
  private departAsepExitX = FINAL_ASEP_X - 265;
  private departSurniKneelX = 468;
  private departBramaStartX = FINAL_BRAMA_KNEEL_X;
  private departCamFocusX = 475;
  private departZoomTriggered = false;
  private departPanelShown = false;
  private departTransitionStarted = false;
  private departSubtitleStep = 0;
  private cgFadeOutTimer = 0;
  private departBramaRiseDustDone = false;
  private departBramaSwordDropped = false;
  private departFootstepTimer = 0;
  private endingAFromDefeat = false;
  private endingADropGolokDropped = false;
  private endingBFromAsepX = FINAL_ASEP_X;
  private endingBFromSurniX = SURNI_CLIMAX_X;
  private endingBGolokDropped = false;
  private endingBLandingDustDone = false;
  private endingBStrikeImpacted = false;
  private bramaSwordPickedUp = false;
  private asepGolokPickedUp = false;
  private asepCounterParryDone = false;
  private wakeFromBramaX = 530;
  private mutualKillFromAsepX = FINAL_ASEP_X;
  private mutualKillFromBramaX = 495;
  private mutualKillRaphSwordDropped = false;
  private mutualKillAsepGolokDropped = false;
  private mutualKillRaphDustDone = false;
  private mutualKillImpaleTriggered = false;
  private mutualKillCgShown = false;
  private mutualKillCgFading = false;
  private mutualKillSeparated = false;
  private mutualKillBeatStep = 0;
  private mutualKillAsepStartX = 430;
  private heartbeatTimer = 0;
  private crawlProgress = 0;
  private crawlSpeedMult = 1;
  private crawlDone = false;
  private crawlSpeedUpKey = false;
  private crawlSpeedUpPointer = false;

  // Presses that arrive during hit-stop or mid-animation are kept for 150ms so inputs never feel dropped.
  private readonly buffered = { attack: 0, parry: 0, dash: 0, ult: 0 };

  private lastAsepHp = -1;
  private lastBramaHp = -1;
  private lastResolve = -1;
  private lastResolveReady = false;
  private lastPhaseLabel = '';
  private lastParryAlert = false;
  private qteTouchOnly = false;
  private chargeSparkAccum = 0;
  private bossDragAccum = 0;
  private skillVfxAccum = 0;
  /** The full-screen cut-in for the Phase 3 Amarah-Duka ultimate only fires once per battle. */
  private ultCutInUsedP3 = false;
  private griefAuraAccum = 0;

  private asepActor!: CutsceneActor;
  private bramaActor!: CutsceneActor;
  private surniActor!: CutsceneActor;
  private guardLeftActor!: CutsceneActor;
  private guardRightActor!: CutsceneActor;
  private arrestFromAsepX = FINAL_ASEP_X;
  private arrestFromSurniX = SURNI_CLIMAX_X;
  private arrestFromBramaX = FINAL_BRAMA_KNEEL_X;
  private arrestRiseDustDone = false;
  private arrestShackled = false;
  private arrestCgStarted = false;
  private arrestThrustDone = false;
  private scubaDanceStartTriggered = false;
  private scubaDanceCooldownTriggered = false;
  private scubaDanceCooldownAt = 0;
  private scubaSparkAccum = 0;
  private scubaBubbleActor: CutsceneActor | null = null;
  private dawnRomanceActor: CutsceneActor | null = null;
  private kissSpriteSwapped = false;
  private kissSpriteStart = 0;
  private dawnDialogueDone = false;
  private kissCgCountdown = -1;
  private kissChimePlayed = false;

  private guestActors: CutsceneActor[] = [];
  private guestBaseX: number[] = [];
  private guestCower = 0;
  private guestsShocked = false;
  private endingDBreachDustDone = false;
  private endingDBreachPetalsDone = false;
  private endingDBreachRunPhase = 0;
  private endingCEscortPhase = 0;
  private endingCEscortPrevX = 0;
  private qteGuardActors: CutsceneActor[] = [];
  private qteIndex = 0;
  private qteTimer = 0;
  private qteArmDelay = 0;
  private qteMissCount = 0;
  private qteStaggerTimer = 0;
  private qteSlowMoTimer = 0;
  private qteAnimClock = 0;
  private qteSlashFromX = 300;
  private qteSlashTargetX = 300;
  private qteSlashLaunchDustDone = false;
  private endingDDuelCheckpoint = false;
  private endingDDuelIndex = 0;
  private endingDDuelTimer = 0;
  private endingDDuelArmDelay = 0;
  private endingDDuelMissCount = 0;
  private endingDDuelStaggerTimer = 0;
  private endingDDuelSlowMoTimer = 0;
  private endingDDuelAnimClock = 0;
  private endingDDuelFromAsepX = 380;
  private endingDDuelFromBramaX = 520;
  private endingDDuelSwordDropped = false;
  private endingDDuelMashProgress = ENDING_D_MASH_START;
  private endingDDuelMashTimer = 0;
  private endingDDuelMashSparkTimer = 0;
  private endingDMashTapQueue = 0;
  private endingDDuelFinisherDustDone = false;
  private endingDDuelRushFxDone = false;
  private endingDShockFlashDone = false;
  private endingDBlackoutSpriteFaded = false;
  private endingDBetrayalImpacted = false;
  private endingDBetrayalWarningShown = false;
  private endingDBramaTurnAccentDone = false;
  private endingDBlackoutSubStep = 0;
  private endingDFailReason: 'qte' | 'duel' = 'qte';
  private endingDFailDustDone = false;
  private endingDFailGolokDropped = false;
  private endingDFailDialogueStarted = false;

  public readonly vfx: BattleVfxState = {
    active: false,
    flashAlpha: 0,
    flashColor: '#ffffff',
    impactFlashFrames: 0,
    sakugaInvertFrames: 0,
    impactFlashColor: '#fff7e0',
    speedlinesAlpha: 0,
    letterboxAlpha: 0,
    spotlightAlpha: 0,
    spotlightX: 455,
    slashes: [],
    sparks: [],
    dusts: [],
    rings: [],
    groundCracks: [],
    afterimages: [],
    props: [],
    texts: [],
    customScene: 'none',
    actorOverrides: null,
    criticalPulse: 0,
    phase3Atmosphere: false,
    endingAPanProgress: 0,
    endingBPanProgress: 0,
    endingCPanProgress: 0,
    endingAHillMode: 'walk',
    endingAHillResponseT: 0
  };

  constructor(
    dialogue: DialogueManager,
    camera: Camera,
    transition: Transition,
    audio: AudioEngine,
    assets: AssetManager,
    els: BattleElements,
    callbacks: BattleCallbacks
  ) {
    this.dialogue = dialogue;
    this.camera = camera;
    this.transition = transition;
    this.audio = audio;
    this.assets = assets;
    this.els = els;
    this.callbacks = callbacks;
    this.duel = new DuelSystem((fx) => this.handleFx(fx));

    els.duel.retryButton.addEventListener('click', () => {
      this.audio.unlock();
      if (this.phase === 'ending_d_gameover') {
        this.retryEndingD();
        return;
      }
      this.retryDuel();
    });
    els.duel.acceptButton.addEventListener('click', () => {
      this.audio.unlock();
      if (this.phase === 'ending_d_gameover') {
        this.audio.playChoiceConfirm();
        this.returnToTitleFromEndingD();
        return;
      }
      this.acceptDefeat();
    });
    els.cg.overlay.addEventListener('pointerdown', () => this.skipCg());
    window.addEventListener('pointerdown', () => {
      if (this.phase !== 'ending_d_duel') {
        return;
      }
      const moment = ENDING_D_DUEL_MOMENTS[this.endingDDuelIndex];
      if (!moment || moment.kind !== 'mash') {
        return;
      }
      this.endingDMashTapQueue += 1;
    });

    const triggerClash = (): void => {
      if (this.phase === 'ending_b_finisher_prompt') {
        this.audio.unlock();
        this.triggerEndingBMutualKill();
      }
    };
    els.finalClashButton.addEventListener('click', triggerClash);
    els.finalClashPrompt.addEventListener('pointerdown', (e) => {
      if (e.target === els.finalClashPrompt) {
        triggerClash();
      }
    });

    els.endingCrawl.overlay.addEventListener('pointerdown', () => {
      if (
        this.phase !== 'ending_a_cinematic_crawl' &&
        this.phase !== 'ending_b_cinematic_crawl' &&
        this.phase !== 'ending_c_cinematic_crawl' &&
        this.phase !== 'ending_d_cinematic_crawl'
      ) {
        return;
      }
      this.audio.unlock();
      if (this.crawlDone) {
        this.audio.playChoiceConfirm();
        const completedEnding: EndingId =
          this.phase === 'ending_a_cinematic_crawl'
            ? 'ending_a'
            : this.phase === 'ending_b_cinematic_crawl'
              ? 'ending_b'
              : this.phase === 'ending_c_cinematic_crawl'
                ? 'ending_c'
                : 'ending_d';
        this.finishEnding(completedEnding);
        return;
      }
      this.crawlSpeedUpPointer = true;
    });
    const releaseCrawlPointer = (): void => {
      this.crawlSpeedUpPointer = false;
    };
    els.endingCrawl.overlay.addEventListener('pointerup', releaseCrawlPointer);
    els.endingCrawl.overlay.addEventListener('pointercancel', releaseCrawlPointer);
    els.endingCrawl.overlay.addEventListener('pointerleave', releaseCrawlPointer);
  }

  public get isActive(): boolean {
    return this.phase !== 'idle';
  }

  public getExpectedBgm(): BgmTrack {
    if (this.phase === 'idle') {
      return 'none';
    }
    if (this.duelMode === 'skirmish') {
      return 'koridor_skirmish';
    }
    if (
      this.phase === 'ending_a_drop_golok' ||
      this.phase === 'ending_a_balairung' ||
      this.phase === 'ending_a_depart' ||
      this.phase === 'ending_a_cg' ||
      this.phase === 'ending_a_hill_dialogue' ||
      this.phase === 'ending_a_hill_accept' ||
      this.phase === 'ending_a_storm_beat' ||
      this.phase === 'ending_a_cinematic_crawl'
    ) {
      return 'ending_a';
    }
    if (this.phase === 'ending_b_cinematic_crawl') {
      return 'ending_b_requiem';
    }
    if (
      this.phase === 'ending_d_blackout' ||
      this.phase === 'ending_d_death_wait' ||
      this.phase === 'ending_d_gameover' ||
      this.phase === 'ending_d_cinematic_crawl'
    ) {
      return 'ending_b';
    }
    if (
      this.phase === 'ending_d_breach' ||
      this.phase === 'ending_d_intro_dialogue' ||
      this.phase === 'ending_d_qte' ||
      this.phase === 'ending_d_qte_slash' ||
      this.phase === 'ending_d_qte_dialogue' ||
      this.phase === 'ending_d_duel_intro'
    ) {
      return 'battle';
    }
    if (
      this.phase === 'ending_d_duel' ||
      this.phase === 'ending_d_duel_action' ||
      this.phase === 'ending_d_duel_helm_cutin' ||
      this.phase === 'ending_d_duel_finisher_pause'
    ) {
      return 'battle_intense';
    }
    if (
      this.phase === 'ending_c_expose_dialogue' ||
      this.phase === 'ending_c_arrest'
    ) {
      return 'koridor_istana';
    }
    if (
      this.phase === 'ending_c_cg' ||
      this.phase === 'ending_c_dawn_romance'
    ) {
      return 'taman_istana';
    }
    if (
      this.phase === 'ending_c_arrest_cg' ||
      this.phase === 'ending_c_relief'
    ) {
      return 'none';
    }
    if (
      this.phase === 'ending_c_kiss_cg' ||
      this.phase === 'ending_c_scuba_dance' ||
      this.phase === 'ending_c_cinematic_crawl'
    ) {
      return 'ending_c';
    }
    if (
      this.phase === 'ending_b_collapse' ||
      this.phase === 'ending_b_kneel' ||
      this.phase === 'ending_b_surni_dialogue' ||
      this.phase === 'ending_b_brama_wake' ||
      this.phase === 'ending_b_asep_counter' ||
      this.phase === 'ending_b_phase3_dialogue' ||
      this.phase === 'ending_b_berserk_cg' ||
      this.phase === 'ending_b_mutual_kill' ||
      this.phase === 'ending_d_betrayal' ||
      this.phase === 'ending_d_stomp_flash' ||
      this.phase === 'ending_d_stomp_cg' ||
      this.phase === 'ending_d_humiliation' ||
      this.phase === 'defeat_wait' ||
      this.phase === 'defeat_panel' ||
      this.phase === 'defeat_dialogue'
    ) {
      return 'none';
    }
    if (this.duel.phase === 3 || this.phase === 'phase3_banner' || this.phase === 'ending_b_finisher_prompt') {
      return 'battle_phase3';
    }
    if (this.duel.phase === 2 || this.phase === 'phase2_banner') {
      return 'battle_intense';
    }
    return 'battle';
  }

  public reset(): void {
    this.phase = 'idle';
    this.duelMode = 'boss';
    this.onSkirmishComplete = null;
    this.phaseTimer = 0;
    this.hitStopTimer = 0;
    this.clashSlowMoTimer = 0;
    this.clashPromptTimer = 0;
    this.bannerTimer = 0;
    this.cgShown = false;
    this.endingAFromDefeat = false;
    this.endingADropGolokDropped = false;
    this.endingBStrikeImpacted = false;
    this.departZoomTriggered = false;
    this.departTransitionStarted = false;
    this.arrestRiseDustDone = false;
    this.arrestShackled = false;
    this.arrestCgStarted = false;
    this.arrestThrustDone = false;
    this.scubaDanceStartTriggered = false;
    this.scubaDanceCooldownTriggered = false;
    this.scubaDanceCooldownAt = 0;
    this.scubaSparkAccum = 0;
    this.audio.stopScubaDanceLoop();
    this.dawnRomanceActor = null;
    this.kissSpriteSwapped = false;
    this.kissSpriteStart = 0;
    this.dawnDialogueDone = false;
    this.kissCgCountdown = -1;
    this.kissChimePlayed = false;
    this.audio.stopDawnWindLoop();
    this.callbacks.onSetStageLocation?.(null);
    this.guestActors = [];
    this.guestBaseX = [];
    this.guestCower = 0;
    this.endingDBreachDustDone = false;
    this.endingDBreachPetalsDone = false;
    this.endingDBreachRunPhase = 0;
    this.endingCEscortPhase = 0;
    this.endingCEscortPrevX = 0;
    this.qteGuardActors = [];
    this.qteIndex = 0;
    this.qteTimer = 0;
    this.qteArmDelay = 0;
    this.qteMissCount = 0;
    this.qteStaggerTimer = 0;
    this.qteSlowMoTimer = 0;
    this.qteAnimClock = 0;
    this.qteSlashLaunchDustDone = false;
    this.endingDDuelCheckpoint = false;
    this.endingDDuelMashProgress = ENDING_D_MASH_START;
    this.endingDDuelMashTimer = 0;
    this.endingDDuelMashSparkTimer = 0;
    this.endingDMashTapQueue = 0;
    this.endingDDuelFinisherDustDone = false;
    this.endingDDuelRushFxDone = false;
    this.hideEndingDClashMeter();
    this.endingDBetrayalImpacted = false;
    this.endingDBetrayalWarningShown = false;
    this.endingDBramaTurnAccentDone = false;
    this.endingDBlackoutSubStep = 0;
    this.endingDFailDustDone = false;
    this.endingDFailGolokDropped = false;
    this.endingDFailDialogueStarted = false;
    this.cgFadeOutTimer = 0;
    this.heartbeatTimer = 0;
    this.ultCutInUsedP3 = false;
    this.griefAuraAccum = 0;
    this.crawlProgress = 0;
    this.crawlSpeedMult = 1;
    this.crawlDone = false;
    this.crawlSpeedUpKey = false;
    this.crawlSpeedUpPointer = false;
    this.clearBuffered();
    this.els.duel.root.hidden = true;
    this.els.duel.root.removeAttribute('data-phase');
    this.els.duel.defeatPanel.hidden = true;
    const defeatKicker = this.els.duel.defeatPanel.querySelector('.defeat-kicker');
    if (defeatKicker) {
      defeatKicker.textContent = 'ASEP TERJATUH';
    }
    const defeatDesc = this.els.duel.defeatPanel.querySelector('.defeat-card p');
    if (defeatDesc) {
      defeatDesc.textContent = 'Golok terlepas dari tangan. Asep hampir tak sanggup berdiri lagi.';
    }
    this.els.duel.retryButton.textContent = '[1] Ulangi Duel';
    this.els.duel.acceptButton.textContent = '[2] Menyerah';
    this.els.duel.acceptButton.hidden = false;
    this.els.duel.enemyName.textContent = 'BRAMA';
    this.els.duel.phaseMark.hidden = false;
    this.els.duel.parryButton.classList.remove('is-telegraph-alert', 'is-telegraph-crimson');
    this.els.duel.banner.className = '';
    this.els.duel.root.removeAttribute('data-phase');
    this.syncQteTouchButtons(false);
    this.els.duel.banner.textContent = '';
    this.els.finalClashPrompt.hidden = true;
    this.els.endingCrawl.overlay.hidden = true;
    this.els.endingCrawl.overlay.removeAttribute('data-ending');
    this.els.endingCrawl.track.innerHTML = '';
    this.els.endingCrawl.track.style.transform = '';
    this.hideEndingAHugPanel();
    this.hideCutIn();
    this.els.cutin.overlay.removeAttribute('data-mood');
    this.hideCg();
    for (const actor of [this.asepActor, this.bramaActor, this.surniActor]) {
      if (actor) {
        actor.hidden = false;
        actor.alpha = undefined;
      }
    }
    this.vfx.active = false;
    this.vfx.flashAlpha = 0;
    this.vfx.impactFlashFrames = 0;
    this.vfx.sakugaInvertFrames = 0;
    this.vfx.speedlinesAlpha = 0;
    this.vfx.letterboxAlpha = 0;
    this.vfx.spotlightAlpha = 0;
    this.vfx.spotlightX = 455;
    this.vfx.slashes = [];
    this.vfx.sparks = [];
    this.vfx.dusts = [];
    this.vfx.rings = [];
    this.vfx.groundCracks = [];
    this.vfx.afterimages = [];
    this.vfx.props = [];
    this.vfx.texts = [];
    this.vfx.customScene = 'none';
    this.vfx.actorOverrides = null;
    this.vfx.criticalPulse = 0;
    this.vfx.phase3Atmosphere = false;
    this.vfx.endingAPanProgress = 0;
    this.vfx.endingBPanProgress = 0;
    this.vfx.endingCPanProgress = 0;
    this.vfx.endingBAsepX = undefined;
    this.vfx.endingBSurniX = undefined;
    this.vfx.endingBBramaX = undefined;
    this.vfx.endingAHillMode = 'walk';
    this.vfx.endingAHillResponseT = 0;
    this.invalidateHudCache();
    this.callbacks.onDuelActiveChange(false);
  }

  public startDuel(flags: StoryFlags, startPlayerX: number): void {
    this.duelMode = 'boss';
    this.onSkirmishComplete = null;
    this.flags = flags;
    this.flags.endingDRoute = false;
    this.flags.bramaUnmasked = false;
    this.flags.qteSuccessCount = 0;
    this.checkpointPhase = 1;
    this.endingAFromDefeat = false;
    this.endingBStrikeImpacted = false;
    this.approachFromX = Math.max(260, Math.min(340, startPlayerX));

    this.els.duel.enemyName.textContent = 'BRAMA';
    this.els.duel.phaseMark.hidden = false;
    this.els.duel.acceptButton.hidden = false;

    this.setupActors(this.approachFromX, 515, SURNI_X, false);
    this.asepActor.anim = { sheet: 'asep_explore_idle', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.drawSwordSfxPlayed = false;
    this.vfx.active = true;
    this.vfx.customScene = 'none';
    this.vfx.actorOverrides = [this.surniActor, this.bramaActor, this.asepActor];

    this.audio.stopAmbient();
    this.callbacks.onEnterCinematic();
    this.audio.playBgm('battle');

    this.phase = 'approach';
    this.phaseTimer = 0;
  }

  private get floorYOffset(): number {
    return this.duelMode === 'skirmish' ? 10 : 0;
  }

  public startKoridorSkirmish(
    flags: StoryFlags,
    startPlayerX: number,
    onComplete: (finalPlayerX: number) => void
  ): void {
    this.transition.start(
      () => {
        this.reset();
        this.duelMode = 'skirmish';
        this.onSkirmishComplete = onComplete;
        this.flags = flags;

        const asepX = Math.max(540, Math.min(635, startPlayerX));
        this.setupActors(asepX, 755, SURNI_X, false);
        this.surniActor.hidden = true;
        this.bramaActor.visual = 'pengawal_elit';
        this.bramaActor.anim = { sheet: 'pengawal_elit_idle', frame: 0, frameWidth: 80, frameHeight: 64 };

        this.duel.reset({
          phase: 1,
          mode: 'skirmish',
          arenaMinX: 460,
          arenaMaxX: 880,
          asepX,
          bramaX: 755,
          bramaHp: ELITE_GUARD_MAX_HP,
          resolve: 0
        });

        this.neutralizeAnim();
        this.clearBuffered();
        this.vfx.active = true;
        this.vfx.customScene = 'none';
        this.vfx.actorOverrides = [this.bramaActor, this.asepActor];
        this.invalidateHudCache();

        this.els.duel.enemyName.textContent = 'PENGAWAL ELIT';
        this.els.duel.phaseMark.hidden = true;
        this.els.duel.acceptButton.hidden = true;

        this.camera.snap((asepX + 755) / 2, 960);
        this.audio.stopAmbient();
        this.callbacks.onEnterCinematic();
        this.setHudVisible(true);
        this.callbacks.onDuelActiveChange(true);
        this.phase = 'fight_banner';
        this.phaseTimer = 0;
        this.popBanner('HADAPI PENGAWAL ELIT!', 'big');
        this.audio.playBgm('koridor_skirmish');
        this.audio.playSwordDraw();
        this.syncActors();
        this.updateHud();
      },
      { fadeOut: 0.2, hold: 0.05, fadeIn: 0.24 }
    );
  }

  public jumpToFinalChoice(flags: StoryFlags): void {
    this.reset();
    this.duel.reset({
      phase: 2,
      asepX: FINAL_ASEP_X,
      bramaX: FINAL_BRAMA_KNEEL_X,
      bramaHp: 12,
      resolve: 0
    });
    this.flags = flags;
    this.flags.endingDRoute = false;
    this.flags.bramaUnmasked = true;
    this.endingAFromDefeat = false;
    this.endingBStrikeImpacted = false;

    this.setupActors(FINAL_ASEP_X, FINAL_BRAMA_KNEEL_X, SURNI_CLIMAX_X, true);
    this.asepActor.anim = { sheet: 'asep_idle_battle', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.anim = { sheet: 'brama_p2_down', frame: 4, frameWidth: 80, frameHeight: 64 };
    this.surniActor.x = SURNI_CLIMAX_X;
    this.surniActor.anim = { sheet: 'surni_idle_battle', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.vfx.active = true;
    this.vfx.customScene = 'none';
    this.vfx.speedlinesAlpha = 0.25;
    this.vfx.props = [];
    this.spawnProp('brama_sword', FINAL_BRAMA_KNEEL_X + 26, BALAIRUNG_FLOOR_Y, 0, 0, 0);
    this.vfx.actorOverrides = [this.surniActor, this.bramaActor, this.asepActor];

    this.camera.snap(455, 860);
    this.callbacks.onEnterCinematic();
    this.audio.playBgm('battle');

    this.openFinalChoiceDialogue();
  }

  public handleKey(code: string): boolean {
    if (this.phase === 'defeat_panel') {
      if (code === 'Digit1' || code === 'Enter' || code === 'Space') {
        this.retryDuel();
      } else if (code === 'Digit2' && this.duelMode === 'boss') {
        this.acceptDefeat();
      }
      return true;
    }
    if (this.phase === 'ending_d_gameover') {
      if (code === 'Digit1' || code === 'Enter' || code === 'Space') {
        this.retryEndingD();
      } else if (code === 'Digit2') {
        this.audio.playChoiceConfirm();
        this.returnToTitleFromEndingD();
      }
      return true;
    }
    if (this.phase === 'ending_b_finisher_prompt') {
      if (code === 'KeyJ' || code === 'Space' || code === 'Enter' || code === 'KeyE') {
        this.triggerEndingBMutualKill();
        return true;
      }
      return true;
    }
    if (
      this.phase === 'ending_a_cinematic_crawl' ||
      this.phase === 'ending_b_cinematic_crawl' ||
      this.phase === 'ending_c_cinematic_crawl' ||
      this.phase === 'ending_d_cinematic_crawl'
    ) {
      if (code === 'Space' || code === 'Enter' || code === 'KeyE') {
        if (this.crawlDone) {
          this.audio.playChoiceConfirm();
          const completedEnding: EndingId =
            this.phase === 'ending_a_cinematic_crawl'
              ? 'ending_a'
              : this.phase === 'ending_b_cinematic_crawl'
                ? 'ending_b'
                : this.phase === 'ending_c_cinematic_crawl'
                  ? 'ending_c'
                  : 'ending_d';
          this.finishEnding(completedEnding);
        } else if (code === 'Space' || code === 'Enter') {
          this.crawlSpeedUpKey = true;
        }
        return true;
      }
      return false;
    }
    if (
      (this.phase === 'ending_a_cg' ||
        this.phase === 'ending_b_tragedy_cg' ||
        this.phase === 'ending_b_berserk_cg' ||
        this.phase === 'ending_d_stomp_cg') &&
      this.cgShown
    ) {
      if (code === 'Space' || code === 'Enter' || code === 'KeyE') {
        this.skipCg();
        return true;
      }
    }
    return false;
  }

  public handleKeyUp(code: string): void {
    if (code === 'Space' || code === 'Enter') {
      this.crawlSpeedUpKey = false;
    }
  }

  public update(dt: number, input: Readonly<InputState>): void {
    if (this.phase === 'idle') {
      return;
    }

    this.elapsed += dt;
    if (this.cgFadeOutTimer > 0) {
      this.cgFadeOutTimer -= dt;
      if (this.cgFadeOutTimer <= 0) {
        this.hideCg();
      }
    }
    this.updateVfx(dt);
    this.updateBanner(dt);
    this.updateLetterbox(dt);

    if (this.vfx.impactFlashFrames > 0) {
      this.vfx.impactFlashFrames -= 1;
    }
    if ((this.vfx.sakugaInvertFrames ?? 0) > 0) {
      this.vfx.sakugaInvertFrames = (this.vfx.sakugaInvertFrames ?? 0) - 1;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      if (this.phase === 'fight') {
        this.bufferInput(input);
      }
      return;
    }

    this.updateCamera(dt);

    const cutsceneDt = dt * this.getCutsceneTimeScale();

    switch (this.phase) {
      case 'approach': {
        this.phaseTimer += cutsceneDt;
        const p = Math.min(1, this.phaseTimer / APPROACH_TIME);
        const eased = this.easeInOutSine(p);
        this.asepActor.x = this.approachFromX + eased * (385 - this.approachFromX);
        this.asepActor.facing = 'right';
        this.bramaActor.anim = {
          sheet: 'brama_p1_idle',
          frame: Math.floor(this.elapsed * 4.5) % 8,
          frameWidth: 80,
          frameHeight: 64
        };
        this.surniActor.anim = {
          sheet: 'surni_idle_battle',
          frame: Math.floor(this.elapsed * 4.5) % 8,
          frameWidth: 64,
          frameHeight: 64
        };
        if (p < 0.94) {
          this.applyCutsceneRun(this.asepActor, cutsceneDt, 11, 0.14, '#cfc3b0', 'explore');
        } else {
          this.asepActor.pose = 'idle';
          this.asepActor.yOffset = 0;
          this.asepActor.lean = 0;
          this.asepActor.scaleX = 1;
          this.asepActor.scaleY = 1;
          this.asepActor.anim = { sheet: 'asep_explore_idle', frame: 0, frameWidth: 64, frameHeight: 64 };
        }
        if (p >= 1) {
          this.neutralizeAnim();
          this.asepActor.anim = { sheet: 'asep_draw', frame: 0, frameWidth: 64, frameHeight: 64 };
          this.drawSwordSfxPlayed = false;
          this.phase = 'draw_sword';
          this.phaseTimer = 0;
        }
        break;
      }

      case 'draw_sword': {
        this.phaseTimer += cutsceneDt;
        const p = Math.min(1, this.phaseTimer / DRAW_SWORD_TIME);
        this.bramaActor.anim = {
          sheet: 'brama_p1_idle',
          frame: Math.floor(this.elapsed * 4.5) % 8,
          frameWidth: 80,
          frameHeight: 64
        };
        this.surniActor.anim = {
          sheet: 'surni_idle_battle',
          frame: Math.floor(this.elapsed * 4.5) % 8,
          frameWidth: 64,
          frameHeight: 64
        };
        this.asepActor.pose = 'idle';
        this.asepActor.facing = 'right';
        this.asepActor.yOffset = 0;
        this.asepActor.lean = 0;
        this.asepActor.scaleX = 1;
        this.asepActor.scaleY = 1;
        this.asepActor.anim = {
          sheet: 'asep_draw',
          frame: Math.min(5, Math.floor(p * 6)),
          frameWidth: 64,
          frameHeight: 64
        };

        if (!this.drawSwordSfxPlayed && p >= 0.35) {
          this.drawSwordSfxPlayed = true;
          this.audio.playSwordDraw();
          this.spawnSparks(this.asepActor.x + 8, 200, '#e8f4ff', 6);
        }

        if (p >= 0.4 && p <= 0.72) {
          this.asepActor.glint = {
            color: '#e8f4ff',
            intensity: Math.sin(((p - 0.4) / 0.32) * Math.PI) * 0.85,
            offsetX: 16,
            offsetY: -28
          };
        } else {
          this.asepActor.glint = undefined;
        }

        if (p >= 1) {
          this.neutralizeAnim();
          this.phase = 'intro_dialogue';
          this.applyDialogueAliveState();
          this.dialogue.start(getBattleIntroLines(), () => this.beginFight(1));
        }
        break;
      }

      case 'fight_banner': {
        this.phaseTimer += dt;
        this.decayBuffers(dt);
        this.bufferInput(input);
        this.syncActors();
        this.updateHud();
        if (this.phaseTimer >= 0.95) {
          this.phase = 'fight';
        }
        break;
      }

      case 'fight': {
        this.updateFight(dt, input);
        break;
      }

      case 'skirmish_victory_collapse': {
        this.updateSkirmishVictoryCollapse(cutsceneDt);
        break;
      }

      case 'skirmish_victory_dialogue': {
        this.asepActor.yOffset = 0;
        this.asepActor.lean = 0;
        this.asepActor.scaleX = 1;
        this.asepActor.scaleY = 1;
        this.asepActor.anim = {
          sheet: 'asep_idle_battle',
          frame: Math.floor(this.elapsed * 7.2) % 8,
          frameWidth: 64,
          frameHeight: 64
        };
        this.bramaActor.yOffset = 0;
        this.bramaActor.lean = 0;
        this.bramaActor.scaleX = 1;
        this.bramaActor.scaleY = 1;
        this.bramaActor.anim = {
          sheet: 'pengawal_elit_down',
          frame: 4,
          frameWidth: 80,
          frameHeight: 64
        };
        break;
      }

      case 'cutin_ult': {
        this.phaseTimer += dt;
        if (this.phaseTimer >= CUTIN_SPECIAL_TIME) {
          this.hideCutIn();
          this.executeUlt();
        }
        break;
      }

      case 'cutin_boss_ult': {
        this.phaseTimer += dt;
        if (this.phaseTimer >= CUTIN_BOSS_TIME) {
          this.hideCutIn();
          this.resumeFromBossSuperFreeze();
        }
        break;
      }

      case 'cutin_helm': {
        this.phaseTimer += dt;
        if (this.phaseTimer >= CUTIN_HELM_TIME) {
          this.hideCutIn();
          this.startUnmaskAct();
        }
        break;
      }

      case 'unmask_act': {
        this.updateUnmaskAct(cutsceneDt);
        break;
      }

      case 'phase2_banner':
      case 'phase3_banner': {
        this.phaseTimer += dt;
        this.decayBuffers(dt);
        this.bufferInput(input);
        this.syncActors();
        this.updateHud();
        if (this.phaseTimer >= 1.1) {
          this.phase = 'fight';
        }
        break;
      }

      case 'climax': {
        this.updateClimax(cutsceneDt);
        break;
      }

      case 'defeat_wait': {
        this.updateDefeatWait(cutsceneDt);
        break;
      }

      case 'ending_a_drop_golok': {
        this.updateEndingADropGolok(cutsceneDt);
        break;
      }

      case 'ending_a_depart': {
        this.updateEndingADepart(cutsceneDt);
        break;
      }

      case 'ending_a_storm_beat': {
        this.updateEndingAStormBeat(cutsceneDt);
        break;
      }

      case 'ending_a_hill_accept': {
        this.updateEndingAAcceptBeat(dt);
        break;
      }

      case 'ending_a_cg': {
        if (this.cgShown) {
          this.phaseTimer += dt;
          if (this.phaseTimer >= CG_TIME) {
            this.finishCg();
          }
        }
        break;
      }

      case 'ending_a_cinematic_crawl': {
        this.updateEndingACinematicCrawl(dt);
        break;
      }

      case 'ending_b_strike': {
        this.updateEndingBStrike(cutsceneDt);
        break;
      }

      case 'ending_b_tragedy_cg': {
        if (this.cgShown) {
          this.phaseTimer += dt;
          if (this.phaseTimer >= SURNI_TRAGEDY_CG_TIME) {
            this.finishTragedyCg();
          }
        }
        break;
      }

      case 'ending_b_collapse': {
        this.updateEndingBCollapse(cutsceneDt);
        break;
      }

      case 'ending_b_kneel': {
        this.updateEndingBKneel(cutsceneDt);
        break;
      }

      case 'ending_b_brama_wake': {
        this.updateEndingBBramaWake(cutsceneDt);
        break;
      }

      case 'ending_b_asep_counter': {
        this.updateEndingBAsepCounter(cutsceneDt);
        break;
      }

      case 'ending_b_berserk_cg': {
        if (this.cgShown) {
          this.phaseTimer += dt;
          if (this.phaseTimer >= ENDING_B_BERSERK_CG_TIME) {
            this.finishBerserkCg();
          }
        }
        break;
      }

      case 'ending_b_finisher_prompt': {
        this.phaseTimer += cutsceneDt;
        this.vfx.letterboxAlpha = Math.min(1, this.phaseTimer / 0.45);
        break;
      }

      case 'ending_b_mutual_kill': {
        this.updateEndingBMutualKill(cutsceneDt);
        break;
      }

      case 'ending_b_cinematic_crawl': {
        this.updateEndingBCinematicCrawl(dt);
        break;
      }

      case 'ending_c_arrest': {
        this.updateEndingCArrest(cutsceneDt);
        break;
      }

      case 'ending_c_relief': {
        this.updateEndingCRelief(cutsceneDt);
        break;
      }

      case 'ending_c_scuba_dance': {
        this.updateEndingCScubaDance(cutsceneDt);
        break;
      }

      case 'ending_c_dawn_romance': {
        this.updateEndingCDawnRomance(cutsceneDt);
        break;
      }

      case 'ending_c_kiss_cg': {
        this.phaseTimer += dt;
        this.applyDialogueAliveState();
        if (this.dawnRomanceActor && this.phaseTimer > 1) {
          this.dawnRomanceActor.hidden = true;
        }
        break;
      }

      case 'ending_c_cg': {
        // Formal dawn dialogue runs over the misty balcony CG; no timer skip.
        break;
      }

      case 'ending_c_arrest_cg': {
        this.applyDialogueAliveState();
        break;
      }

      case 'ending_c_cinematic_crawl': {
        this.updateEndingCCinematicCrawl(dt);
        break;
      }

      case 'ending_d_breach': {
        this.updateEndingDBreach(cutsceneDt);
        break;
      }

      case 'ending_d_intro_dialogue': {
        this.animateGuests(false);
        this.applyDialogueAliveState();
        break;
      }

      case 'ending_d_qte': {
        this.updateEndingDQte(dt, input);
        break;
      }

      case 'ending_d_qte_slash': {
        this.updateEndingDQteSlash(cutsceneDt);
        break;
      }

      case 'ending_d_qte_dialogue':
      case 'ending_d_duel_intro': {
        this.animateGuests(true);
        this.applyDialogueAliveState();
        for (const g of this.qteGuardActors) {
          g.alert = false;
          g.glint = undefined;
          g.flash = 0;
          g.anim = { sheet: 'pengawal_elit_down', frame: 4, frameWidth: 80, frameHeight: 64 };
        }
        break;
      }

      case 'ending_d_duel': {
        this.updateEndingDDuel(dt, input);
        break;
      }

      case 'ending_d_duel_action': {
        this.updateEndingDDuelAction(cutsceneDt);
        break;
      }

      case 'ending_d_duel_helm_cutin': {
        this.updateEndingDDuelHelmCutin(dt);
        break;
      }

      case 'ending_d_duel_finisher_pause': {
        this.updateEndingDDuelFinisherPause(cutsceneDt);
        break;
      }

      case 'ending_d_standoff_cg': {
        this.animateGuests(true);
        break;
      }

      case 'ending_d_betrayal': {
        this.updateEndingDBetrayal(cutsceneDt);
        break;
      }

      case 'ending_d_stomp_flash': {
        this.phaseTimer += dt;
        this.vfx.flashColor = '#ffffff';
        this.vfx.flashAlpha = Math.max(0, 1 - this.phaseTimer / 0.25);
        if (this.phaseTimer >= 0.25) {
          this.vfx.flashAlpha = 0;
          this.showEndingDStompCg();
        }
        break;
      }

      case 'ending_d_stomp_cg': {
        if (this.cgShown) {
          this.phaseTimer += dt;
          if (this.phaseTimer >= ENDING_D_STOMP_CG_TIME) {
            this.advanceFromEndingDStompCg();
          }
        }
        break;
      }

      case 'ending_d_blackout': {
        this.updateEndingDBlackout(cutsceneDt);
        break;
      }

      case 'ending_d_death_wait': {
        this.updateEndingDDeathWait(cutsceneDt);
        break;
      }

      case 'ending_d_cinematic_crawl': {
        this.updateEndingDCinematicCrawl(dt);
        break;
      }

      case 'intro_dialogue':
      case 'unmask_dialogue':
      case 'final_choice_dialogue':
      case 'defeat_dialogue':
      case 'ending_a_balairung':
      case 'ending_b_clash_dialogue':
      case 'ending_c_expose_dialogue': {
        this.applyDialogueAliveState();
        break;
      }

      case 'ending_b_surni_dialogue':
      case 'ending_b_phase3_dialogue':
        break;

      default:
        break;
    }
  }

  // ------------------------------------------------------------------ setup

  private setupActors(
    asepX: number,
    bramaX: number,
    surniX: number,
    unmasked: boolean
  ): void {
    this.asepActor = {
      id: 'asep',
      visual: 'asep',
      pose: 'idle',
      anim: { sheet: 'asep_idle_battle', frame: 0, frameWidth: 64, frameHeight: 64 },
      x: asepX,
      facing: 'right'
    };
    this.bramaActor = {
      id: 'brama',
      visual: 'brama',
      pose: unmasked ? 'unmasked' : 'idle',
      anim: {
        sheet: unmasked ? 'brama_p2_idle' : 'brama_p1_idle',
        frame: 0,
        frameWidth: 80,
        frameHeight: 64
      },
      x: bramaX,
      facing: 'left'
    };
    this.surniActor = {
      id: 'surni',
      visual: 'surni',
      pose: 'idle',
      anim: { sheet: 'surni_idle_battle', frame: 0, frameWidth: 64, frameHeight: 64 },
      x: surniX,
      facing: 'left'
    };
  }

  private neutralizeAnim(): void {
    for (const actor of [this.asepActor, this.bramaActor, this.surniActor]) {
      actor.hidden = false;
      actor.anim = undefined;
      actor.lean = 0;
      actor.scaleX = 1;
      actor.scaleY = 1;
      actor.shiftX = 0;
      actor.flash = 0;
      actor.glint = undefined;
      actor.darkAura = false;
      actor.tekadAura = false;
      actor.alert = false;
      actor.alpha = undefined;
      actor.yOffset = 0;
    }
  }

  private bufferInput(input: Readonly<InputState>): void {
    if (input.attackPressed) {
      this.buffered.attack = INPUT_BUFFER_WINDOW;
    }
    if (input.parryPressed) {
      this.buffered.parry = INPUT_BUFFER_WINDOW;
    }
    if (input.dashPressed) {
      this.buffered.dash = INPUT_BUFFER_WINDOW;
    }
    if (input.ultPressed) {
      this.buffered.ult = INPUT_BUFFER_WINDOW;
    }
  }

  private decayBuffers(dt: number): void {
    this.buffered.attack = Math.max(0, this.buffered.attack - dt);
    this.buffered.parry = Math.max(0, this.buffered.parry - dt);
    this.buffered.dash = Math.max(0, this.buffered.dash - dt);
    this.buffered.ult = Math.max(0, this.buffered.ult - dt);
  }

  private clearBuffered(): void {
    this.buffered.attack = 0;
    this.buffered.parry = 0;
    this.buffered.dash = 0;
    this.buffered.ult = 0;
    this.chargeSparkAccum = 0;
  }

  // ------------------------------------------------------------------ duel flow

  private beginFight(phase: 1 | 2): void {
    this.checkpointPhase = phase;
    this.ultCutInUsedP3 = false;
    this.clashSlowMoTimer = 0;
    this.clashPromptTimer = 0;
    this.duel.reset({
      phase,
      asepX: Math.max(250, Math.min(480, this.asepActor.x)),
      bramaX: phase === 1 ? 515 : Math.max(250, Math.min(540, this.bramaActor.x)),
      bramaHp: phase === 1 ? BRAMA_MAX_HP : BRAMA_PHASE_BREAK_HP,
      resolve: phase === 1 ? 0 : 35
    });
    this.neutralizeAnim();
    this.clearBuffered();
    this.vfx.speedlinesAlpha = 0;
    this.invalidateHudCache();
    this.setHudVisible(true);
    this.callbacks.onDuelActiveChange(true);
    this.phase = 'fight_banner';
    this.phaseTimer = 0;
    this.popBanner(phase === 1 ? 'DUEL DIMULAI!' : 'FASE 2 — BRAMA MENGAMUK', 'big');
    this.audio.playBgm(phase === 1 ? 'battle' : 'battle_intense');
    this.audio.playQtePrompt();
    this.syncActors();
    this.updateHud();
  }

  private beginEndingDDuel(): void {
    this.endingDDuelCheckpoint = true;
    this.flags.bramaUnmasked = false;
    this.bramaActor.pose = 'idle';
    this.bramaActor.darkAura = false;
    this.bramaActor.x = 520;
    this.asepActor.x = 380;
    this.asepActor.facing = 'right';
    this.bramaActor.facing = 'left';
    this.neutralizeAnim();
    this.clearBuffered();

    this.phase = 'ending_d_duel';
    this.phaseTimer = 0;
    this.endingDDuelIndex = 0;
    this.endingDDuelTimer = ENDING_D_DUEL_MOMENTS[0].window;
    this.endingDDuelArmDelay = 0.25;
    this.endingDDuelMissCount = 0;
    this.endingDDuelStaggerTimer = 0;
    this.endingDDuelSlowMoTimer = 0;
    this.endingDDuelAnimClock = 0;
    this.endingDDuelSwordDropped = false;
    this.endingDDuelMashProgress = ENDING_D_MASH_START;
    this.endingDDuelMashTimer = 0;
    this.endingDDuelMashSparkTimer = 0;
    this.endingDMashTapQueue = 0;
    this.endingDDuelFinisherDustDone = false;
    this.hideEndingDClashMeter();
    this.asepActor.anim = { sheet: 'asep_wedding_guard', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.bramaActor.anim = { sheet: 'brama_wedding_idle', frame: 0, frameWidth: 80, frameHeight: 64 };

    this.vfx.active = true;
    this.vfx.customScene = 'none';
    this.vfx.speedlinesAlpha = 0.25;
    this.vfx.props = [];
    this.vfx.actorOverrides = [
      ...this.guestActors,
      this.surniActor,
      this.bramaActor,
      this.asepActor
    ];
    this.els.duel.root.dataset.phase = 'qte';
    this.els.duel.acceptButton.hidden = true;
    this.setHudVisible(true);
    this.callbacks.onDuelActiveChange(true);
    this.audio.playBgm('battle_intense');
    this.popBanner('DUEL BALAIRUNG — REBUT SURNI!', 'big');
    this.presentEndingDDuelPrompt();
  }

  private presentEndingDDuelPrompt(): void {
    const moment = ENDING_D_DUEL_MOMENTS[this.endingDDuelIndex];
    if (!moment) {
      return;
    }
    this.asepActor.facing = 'right';
    this.bramaActor.facing = 'left';
    const hint = moment.kind === 'mash' ? this.endingDMashHint() : moment.keyHint;
    this.popBanner(`${moment.label} ${hint}`, 'big');
    this.pushText(this.asepActor.x, 148, moment.label, '#ffd875', 11);
    this.audio.playQtePrompt();
    this.camera.pulseZoom(1.1, 0.55);
    this.endingDDuelSlowMoTimer = 0.32;
    if (moment.kind === 'mash') {
      this.endingDDuelMashProgress = ENDING_D_MASH_START;
      this.endingDDuelMashTimer = moment.window;
      this.endingDDuelMashSparkTimer = 0;
      this.endingDMashTapQueue = 0;
      this.els.duel.clashHint.textContent = this.endingDMashHint();
      this.showEndingDClashMeter();
    } else {
      this.hideEndingDClashMeter();
    }
  }

  private isTouchUi(): boolean {
    return (
      document.documentElement.classList.contains('is-touch-device') ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
      navigator.maxTouchPoints > 0
    );
  }

  private endingDMashHint(): string {
    return this.isTouchUi()
      ? 'TAP LAYAR ATAU TOMBOL TEBAS SEKUATNYA!'
      : 'TAP [J / SPASI] SEKUATNYA!';
  }

  private updateEndingDDuel(dt: number, input: Readonly<InputState>): void {
    const moment = ENDING_D_DUEL_MOMENTS[this.endingDDuelIndex];
    if (!moment) {
      return;
    }
    const staggering = this.endingDDuelStaggerTimer > 0;
    const slowMoActive = this.endingDDuelSlowMoTimer > 0;
    const animDt = slowMoActive ? dt * 0.45 : dt;
    this.endingDDuelSlowMoTimer = Math.max(0, this.endingDDuelSlowMoTimer - dt);
    this.endingDDuelAnimClock += animDt;

    this.animateGuests(true);
    this.surniActor.anim = {
      sheet: 'surni_wedding_idle',
      frame: Math.floor(this.endingDDuelAnimClock * 7) % 8,
      frameWidth: 64,
      frameHeight: 64
    };

    if (staggering) {
      this.asepActor.anim = {
        sheet: 'asep_wedding_guard',
        frame: Math.floor(this.endingDDuelAnimClock * 7) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      this.bramaActor.alert = false;
      this.bramaActor.glint = undefined;
      this.bramaActor.darkAura = false;
      this.bramaActor.anim = {
        sheet: this.flags.bramaUnmasked ? 'brama_wedding_unmasked_idle' : 'brama_wedding_idle',
        frame: Math.floor(this.endingDDuelAnimClock * 6) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
      this.endingDDuelStaggerTimer = Math.max(0, this.endingDDuelStaggerTimer - dt);
      if (this.endingDDuelStaggerTimer <= 0) {
        this.endingDDuelTimer = moment.window;
        this.endingDDuelArmDelay = 0.2;
        this.presentEndingDDuelPrompt();
      }
      return;
    }

    // Beat 4 — mash/tap beam lock with a live shove meter.
    if (moment.kind === 'mash') {
      this.updateEndingDDuelMash(dt, input, moment);
      return;
    }

    const progress = 1 - Math.max(0, this.endingDDuelTimer) / Math.max(0.1, moment.window);
    const asepWindupSheet =
      moment.asepSheet === 'asep_wedding_rush' ? 'asep_wedding_rush' : 'asep_wedding_multipary';
    this.asepActor.anim = {
      sheet: asepWindupSheet,
      frame: 0,
      frameWidth: 64,
      frameHeight: 64
    };
    this.bramaActor.alert = true;
    this.bramaActor.darkAura = false;
    this.bramaActor.glint = {
      color: moment.kind === 'parry' ? '#ff9d5c' : moment.kind === 'dash' ? '#ff4a68' : '#ffd875',
      intensity: 0.5 + 0.5 * progress,
      offsetX: -18,
      offsetY: -34
    };
    const raphWindupFrame = (moment.bramaStart ?? 0) + Math.min(2, Math.floor(progress * 3));
    this.bramaActor.anim = {
      sheet: moment.bramaSheet,
      frame: raphWindupFrame,
      frameWidth: 80,
      frameHeight: 64
    };

    if (this.endingDDuelArmDelay > 0) {
      this.endingDDuelArmDelay = Math.max(0, this.endingDDuelArmDelay - dt);
      return;
    }

    this.endingDDuelTimer -= dt;
    const anyPressed = input.attackPressed || input.parryPressed || input.dashPressed;
    if (anyPressed) {
      const matched =
        (moment.kind === 'attack' && input.attackPressed && !input.parryPressed && !input.dashPressed) ||
        (moment.kind === 'parry' && input.parryPressed && !input.attackPressed && !input.dashPressed) ||
        (moment.kind === 'dash' && input.dashPressed && !input.attackPressed && !input.parryPressed);
      if (matched && this.endingDDuelTimer > 0) {
        this.triggerEndingDDuelSuccess();
      } else {
        this.staggerEndingDDuel();
      }
      return;
    }

    if (this.endingDDuelTimer <= 0) {
      this.staggerEndingDDuel();
    }
  }

  private staggerEndingDDuel(): void {
    this.hideEndingDClashMeter();
    this.endingDDuelMissCount += 1;
    this.audio.playQteMiss();
    this.camera.shake(5.5, 0.28);
    this.vfx.flashColor = '#ff2b40';
    this.vfx.flashAlpha = 0.45;
    this.vfx.speedlinesAlpha = 0;
    this.popBanner('TERLENA! COBA LAGI', 'big');
    this.pushText(this.asepActor.x, 160, 'TERLENA!', '#ff7a86', 10);

    if (this.endingDDuelMissCount >= 3) {
      this.failEndingD('duel');
      return;
    }

    this.endingDDuelStaggerTimer = 0.5;
    this.asepActor.anim = { sheet: 'asep_wedding_guard', frame: 0, frameWidth: 64, frameHeight: 64 };
  }

  private triggerEndingDDuelSuccess(): void {
    const moment = ENDING_D_DUEL_MOMENTS[this.endingDDuelIndex];
    if (!moment) {
      return;
    }
    this.bramaActor.alert = false;
    this.bramaActor.glint = undefined;
    this.endingDDuelFromAsepX = this.asepActor.x;
    this.endingDDuelFromBramaX = this.bramaActor.x;
    this.endingDDuelSwordDropped = false;
    this.endingDDuelRushFxDone = false;

    if (moment.kind === 'parry') {
      this.audio.playParryDeflect();
      this.audio.playBladeHit(true);
      this.spawnSparks((this.asepActor.x + this.bramaActor.x) * 0.5, 190, '#ffd875', 26);
      this.spawnRing((this.asepActor.x + this.bramaActor.x) * 0.5, 190, 6, 44, '#fff2b2', 3, 0.28);
    } else if (moment.kind === 'dash') {
      this.audio.playDashWhoosh();
      this.spawnDust(this.asepActor.x, 224, -1, 6, '#90d8ff');
    } else {
      this.audio.playSlash(3);
      this.audio.playBladeHit(true);
      this.audio.playDashWhoosh();
      this.spawnDust(this.asepActor.x - 4, 224, -1, 7, '#d4c9b8');
      this.spawnArcSlash(this.bramaActor.x - 10, 190, 42, 28, -1.3, 0.9, '#ffd875', '#ffffff', 7, 1, 0.3);
      this.spawnDirectionalSparks(this.bramaActor.x - 8, 190, 1, '#ffd875', 28);
    }

    if (moment.crownSplit) {
      this.triggerEndingDCrownSplit(moment.successText);
      return;
    }

    if (moment.finisher) {
      this.vfx.sakugaInvertFrames = 2;
      this.vfx.impactFlashFrames = 2;
      this.vfx.impactFlashColor = '#fff7e0';
    }

    this.camera.shake(5, 0.25);
    this.camera.pulseZoom(1.14, 0.38);
    this.hitStopTimer = 0.14;
    this.triggerRgbSplit(130);
    this.popBanner(moment.successText, 'gold');
    this.phase = 'ending_d_duel_action';
    this.phaseTimer = 0;
  }

  /** Mash-beat win: the shove breaks the lock, then the Jamang crown cleaves apart. */
  private triggerEndingDCrownSplit(successText: string): void {
    this.hideEndingDClashMeter();
    this.flags.bramaUnmasked = true;
    this.bramaActor.pose = 'unmasked';
    this.bramaActor.alert = false;
    this.bramaActor.glint = undefined;
    this.bramaActor.darkAura = false;
    this.bramaActor.anim = {
      sheet: 'brama_wedding_unmasked_idle',
      frame: 0,
      frameWidth: 80,
      frameHeight: 64
    };
    this.asepActor.anim = { sheet: 'asep_wedding_clash', frame: 9, frameWidth: 64, frameHeight: 64 };
    this.vfx.sakugaInvertFrames = 2;
    this.vfx.impactFlashFrames = 2;
    this.vfx.impactFlashColor = '#fff0cf';
    this.audio.playArmorShatter();
    this.audio.playCutInDrop();
    this.camera.shake(7, 0.45);
    this.hitStopTimer = 0.16;
    this.triggerRgbSplit(180);
    this.popBanner(successText, 'gold');
    // Golden jamang shards burst off the cleaved bridal crown
    this.spawnSparks(this.bramaActor.x - 2, 168, '#ffd875', 34);
    this.spawnDirectionalSparks(this.bramaActor.x - 6, 168, 1, '#fff2b2', 22);
    this.spawnProp('helmet_shard', this.bramaActor.x - 4, 196, 46, -150, 22);
    this.spawnProp('helmet_shard', this.bramaActor.x + 6, 196, -34, -130, -18);
    this.phase = 'ending_d_duel_helm_cutin';
    this.phaseTimer = 0;
    this.showCutIn({
      cg: 'cutin_mahkota_pecah',
      title: 'MAHKOTA TERBELAH!',
      shout: 'MAHKOTA PERNIKAHANKU... KAU BELAH JUGA?!',
      side: 'right',
      theme: 'gold'
    });
  }

  private showEndingDClashMeter(): void {
    this.els.duel.clashMeter.hidden = false;
    this.updateEndingDClashMeter();
  }

  private hideEndingDClashMeter(): void {
    this.els.duel.clashMeter.hidden = true;
  }

  private updateEndingDClashMeter(): void {
    const pct = Math.floor(Math.max(0, Math.min(1, this.endingDDuelMashProgress)) * 100);
    this.els.duel.clashFill.style.width = `${pct}%`;
    this.els.duel.clashLabel.textContent = `DORONGAN ASEP ${pct}%`;
    this.els.duel.clashFill.classList.toggle('is-winning', pct >= 100);
  }

  /** Beat 4 shove-lock: taps feed the meter while Brama's weight bleeds it away. */
  private updateEndingDDuelMash(
    dt: number,
    input: Readonly<InputState>,
    moment: EndingDDuelMoment
  ): void {
    this.endingDDuelAnimClock += dt;
    this.asepActor.x = 393;
    this.bramaActor.x = 517;
    this.asepActor.facing = 'right';
    this.bramaActor.facing = 'left';

    const f = Math.floor(this.endingDDuelAnimClock * 11) % 8;
    this.asepActor.anim = {
      sheet: 'asep_wedding_clash',
      frame: 2 + (f % 4),
      frameWidth: 64,
      frameHeight: 64
    };
    this.bramaActor.anim = {
      sheet: 'brama_wedding_crown_clash',
      frame: f,
      frameWidth: 80,
      frameHeight: 64
    };
    this.bramaActor.alert = true;
    this.bramaActor.darkAura = false;
    this.bramaActor.glint = {
      color: '#ffd875',
      intensity: 0.55 + 0.45 * this.endingDDuelMashProgress,
      offsetX: -18,
      offsetY: -34
    };

    // Relentless lightning sparks pouring off the blade seam.
    this.endingDDuelMashSparkTimer -= dt;
    if (this.endingDDuelMashSparkTimer <= 0) {
      this.endingDDuelMashSparkTimer = 0.065;
      const seamX = (this.asepActor.x + this.bramaActor.x) * 0.5 + (Math.random() - 0.5) * 10;
      const seamY = 186 + (Math.random() - 0.5) * 14;
      this.spawnSparks(seamX, seamY, Math.random() < 0.4 ? '#ffffff' : '#ffd875', 5 + Math.floor(Math.random() * 5));
      if (Math.random() < 0.5) {
        this.spawnArcSlash(
          seamX,
          seamY,
          14 + Math.random() * 10,
          8 + Math.random() * 6,
          -1.4,
          1.2,
          '#fff2b2',
          '#ffffff',
          2.5,
          1,
          0.14
        );
      }
    }
    this.camera.shake(1.6 + 2.4 * this.endingDDuelMashProgress, 0.06);
    this.vfx.speedlinesAlpha = Math.max(this.vfx.speedlinesAlpha, 0.35);

    if (this.endingDDuelArmDelay > 0) {
      this.endingDDuelArmDelay = Math.max(0, this.endingDDuelArmDelay - dt);
      this.updateEndingDClashMeter();
      return;
    }

    // Every tap (button, key, or anywhere on screen) counts toward the shove.
    const taps = (input.attackPressed ? 1 : 0) + this.endingDMashTapQueue;
    this.endingDMashTapQueue = 0;
    if (taps > 0) {
      this.endingDDuelMashProgress = Math.min(1, this.endingDDuelMashProgress + taps * ENDING_D_MASH_TAP_GAIN);
      this.audio.playBladeHit(true);
      this.camera.pulseZoom(1.05, 0.12);
      this.spawnDirectionalSparks(this.bramaActor.x - 8, 190, 1, '#fff2b2', 6);
    }
    if (input.attackHeld) {
      this.endingDDuelMashProgress = Math.min(1, this.endingDDuelMashProgress + dt * ENDING_D_MASH_HOLD_GAIN);
    }

    // Win the instant the meter is full — checked BEFORE the decay can nibble it back.
    if (this.endingDDuelMashProgress >= 1) {
      this.endingDDuelMashProgress = 1;
      this.updateEndingDClashMeter();
      this.vfx.speedlinesAlpha = 0.2;
      this.triggerEndingDCrownSplit(moment.successText);
      return;
    }

    this.endingDDuelMashProgress = Math.max(0, this.endingDDuelMashProgress - dt * ENDING_D_MASH_DECAY);
    this.endingDDuelMashTimer = Math.max(0, this.endingDDuelMashTimer - dt);
    this.updateEndingDClashMeter();

    if (this.endingDDuelMashTimer <= 0) {
      this.staggerEndingDDuel();
    }
  }

  private updateEndingDDuelAction(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / ENDING_D_DUEL_ACTION_TIME);
    const moment = ENDING_D_DUEL_MOMENTS[this.endingDDuelIndex];
    if (!moment) {
      return;
    }

    this.animateGuests(true);
    this.surniActor.anim = {
      sheet: 'surni_wedding_idle',
      frame: Math.floor(this.elapsed * 7) % 8,
      frameWidth: 64,
      frameHeight: 64
    };

    const ease = this.easeOutCubic(Math.min(1, p / 0.65));
    const asepStart = moment.asepStart ?? 0;
    const asepSpan = moment.asepSpan ?? 8;
    const raphStart = moment.bramaStart ?? 0;
    const raphSpan = moment.bramaSpan ?? 8;
    if (moment.kind === 'dash') {
      this.asepActor.x = this.endingDDuelFromAsepX + (440 - this.endingDDuelFromAsepX) * ease;
      this.asepActor.anim = {
        sheet: 'asep_wedding_breach_slash',
        frame: Math.min(3, Math.floor(p * 4)),
        frameWidth: 64,
        frameHeight: 64
      };
      this.bramaActor.x = this.endingDDuelFromBramaX - 24 * ease;
      this.bramaActor.anim = {
        sheet: 'brama_wedding_clash',
        frame: 3 + Math.min(3, Math.floor(p * 4)),
        frameWidth: 80,
        frameHeight: 64
      };
    } else if (moment.finisher) {
      this.asepActor.x = this.endingDDuelFromAsepX + (FINAL_ASEP_X - this.endingDDuelFromAsepX) * ease;
      this.asepActor.anim = {
        sheet: moment.asepSheet,
        frame: asepStart + Math.min(asepSpan - 1, Math.floor(p * asepSpan)),
        frameWidth: 64,
        frameHeight: 64
      };
      this.bramaActor.x = this.endingDDuelFromBramaX + (FINAL_BRAMA_KNEEL_X - this.endingDDuelFromBramaX) * ease;
      this.bramaActor.darkAura = false;
      this.bramaActor.flash = Math.max(0, 0.6 * (1 - p * 1.6));
      // The rabid combo is cut short halfway through, then Brama buckles into the kneel.
      const raphToppled = p >= 0.5;
      this.bramaActor.anim = raphToppled
        ? {
            sheet: 'brama_wedding_kneel_stagger',
            frame: Math.min(5, Math.floor(((p - 0.5) / 0.5) * 6)),
            frameWidth: 80,
            frameHeight: 64
          }
        : {
            sheet: moment.bramaSheet,
            frame: raphStart + Math.min(raphSpan - 1, Math.floor(p * 2 * raphSpan)),
            frameWidth: 80,
            frameHeight: 64
          };
      if (!this.endingDDuelSwordDropped && p >= 0.4) {
        this.endingDDuelSwordDropped = true;
        this.audio.playWeaponDrop();
        this.spawnProp('brama_sword', this.bramaActor.x + 12, 200, 36, -120, 10);
      }
    } else if (moment.kind === 'attack') {
      // Reckless rush: a real lunge that closes the gap to Brama instead of shuffling in place.
      const dashEase = this.easeOutCubic(Math.min(1, p / 0.6));
      const rushTargetX = this.bramaActor.x - 54;
      this.asepActor.x = this.endingDDuelFromAsepX + (rushTargetX - this.endingDDuelFromAsepX) * dashEase;
      this.asepActor.yOffset = -Math.sin(Math.min(1, p / 0.7) * Math.PI) * 10;
      const rushSpan = Math.min(1, p / 0.55);
      this.asepActor.anim = {
        sheet: moment.asepSheet,
        frame: asepStart + Math.min(asepSpan - 1, Math.floor(rushSpan * asepSpan)),
        frameWidth: 64,
        frameHeight: 64
      };
      if (!this.endingDDuelRushFxDone) {
        this.endingDDuelRushFxDone = true;
        this.spawnDust(this.asepActor.x - 4, 224, -1, 7, '#d4c9b8');
        this.camera.pulseZoom(1.08, 0.3);
      }
      this.vfx.speedlinesAlpha = Math.max(this.vfx.speedlinesAlpha, 0.32 * (1 - p * 0.6));
      this.bramaActor.flash = Math.max(0, 0.6 * (1 - p * 2));
      this.bramaActor.anim = {
        sheet: moment.bramaSheet,
        frame: raphStart + Math.min(raphSpan - 1, Math.floor(p * raphSpan)),
        frameWidth: 80,
        frameHeight: 64
      };
    } else {
      this.asepActor.x = this.endingDDuelFromAsepX + (430 - this.endingDDuelFromAsepX) * Math.sin(ease * Math.PI * 0.5);
      this.asepActor.anim = {
        sheet: moment.asepSheet,
        frame: asepStart + Math.min(asepSpan - 1, Math.floor(p * asepSpan)),
        frameWidth: 64,
        frameHeight: 64
      };
      this.bramaActor.flash = Math.max(0, 0.6 * (1 - p * 2));
      this.bramaActor.anim = {
        sheet: moment.bramaSheet,
        frame: raphStart + Math.min(raphSpan - 1, Math.floor(p * raphSpan)),
        frameWidth: 80,
        frameHeight: 64
      };
    }

    if (p >= 1) {
      this.asepActor.yOffset = 0;
      this.bramaActor.flash = 0;
      if (moment.finisher) {
        // Hang on the killing blow for a beat before the tableau settles.
        this.endingDDuelFinisherDustDone = false;
        this.endingDDuelAnimClock = 0;
        this.phase = 'ending_d_duel_finisher_pause';
        this.phaseTimer = 0;
        this.vfx.speedlinesAlpha = 0.35;
        this.camera.pulseZoom(1.12, 0.9);
        this.audio.playHeartbeat();
        return;
      }
      this.endingDDuelIndex += 1;
      if (this.endingDDuelIndex >= ENDING_D_DUEL_MOMENTS.length) {
        this.startEndingDStandoffCg();
      } else {
        this.asepActor.x = 395;
        this.bramaActor.x = 515;
        this.phase = 'ending_d_duel';
        this.endingDDuelTimer = ENDING_D_DUEL_MOMENTS[this.endingDDuelIndex].window;
        this.endingDDuelArmDelay = 0.14;
        this.presentEndingDDuelPrompt();
      }
    }
  }

  private updateEndingDDuelFinisherPause(dt: number): void {
    this.phaseTimer += dt;
    this.endingDDuelAnimClock += dt;
    this.animateGuests(true);

    this.asepActor.x = FINAL_ASEP_X;
    this.asepActor.facing = 'right';
    this.asepActor.anim = { sheet: 'asep_wedding_multipary', frame: 7, frameWidth: 64, frameHeight: 64 };
    this.bramaActor.x = FINAL_BRAMA_KNEEL_X;
    this.bramaActor.facing = 'left';
    this.bramaActor.alert = false;
    this.bramaActor.glint = undefined;
    this.bramaActor.darkAura = false;
    this.bramaActor.anim = { sheet: 'brama_wedding_kneel_stagger', frame: 5, frameWidth: 80, frameHeight: 64 };
    this.surniActor.x = SURNI_CLIMAX_X;
    this.surniActor.facing = 'left';
    this.surniActor.anim = {
      sheet: 'surni_wedding_idle',
      frame: Math.floor(this.endingDDuelAnimClock * 7) % 8,
      frameWidth: 64,
      frameHeight: 64
    };

    if (!this.endingDDuelFinisherDustDone && this.phaseTimer >= 0.3) {
      this.endingDDuelFinisherDustDone = true;
      this.audio.playHeavyImpact();
      this.camera.shake(4.5, 0.35);
      this.spawnDust(this.bramaActor.x, 224, -1, 10, '#d4c9b8');
      this.spawnRing(this.bramaActor.x, 218, 6, 46, '#fff2b2', 3, 0.4);
    }

    if (this.phaseTimer >= ENDING_D_FINISHER_PAUSE_TIME) {
      this.startEndingDStandoffCg();
    }
  }

  private updateEndingDDuelHelmCutin(dt: number): void {
    this.phaseTimer += dt;
    this.animateGuests(true);
    if (this.phaseTimer >= ENDING_D_HELM_CUTIN_TIME) {
      this.hideCutIn();
      this.endingDDuelIndex += 1;
      this.asepActor.x = 395;
      this.bramaActor.x = 515;
      this.bramaActor.pose = 'unmasked';
      this.bramaActor.darkAura = false;
      this.bramaActor.anim = {
        sheet: 'brama_wedding_unmasked_idle',
        frame: 0,
        frameWidth: 80,
        frameHeight: 64
      };
      this.phase = 'ending_d_duel';
      this.endingDDuelTimer = ENDING_D_DUEL_MOMENTS[this.endingDDuelIndex].window;
      this.endingDDuelArmDelay = 0.18;
      this.presentEndingDDuelPrompt();
    }
  }

  private startEndingDStandoffCg(): void {
    this.setHudVisible(false);
    this.els.duel.root.removeAttribute('data-phase');
    this.callbacks.onDuelActiveChange(false);
    this.vfx.speedlinesAlpha = 0.25;
    // Freeze the live tableau in the exact standoff layout beneath the CG.
    this.asepActor.x = FINAL_ASEP_X;
    this.asepActor.facing = 'right';
    this.asepActor.anim = { sheet: 'asep_wedding_clash', frame: 9, frameWidth: 64, frameHeight: 64 };
    this.bramaActor.x = FINAL_BRAMA_KNEEL_X;
    this.bramaActor.facing = 'left';
    this.bramaActor.darkAura = false;
    this.bramaActor.anim = { sheet: 'brama_wedding_kneel_stagger', frame: 5, frameWidth: 80, frameHeight: 64 };
    this.surniActor.x = SURNI_CLIMAX_X;
    this.surniActor.facing = 'left';
    this.surniActor.anim = { sheet: 'surni_wedding_idle', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.phase = 'ending_d_standoff_cg';
    this.phaseTimer = 0;
    this.showActionCg('ending_d_standoff');
    this.els.cg.overlay.classList.add('is-dialogue-backdrop');
    this.dialogue.start(getEndingDStandoffLines(this.flags), () => {
      this.els.cg.overlay.classList.remove('is-dialogue-backdrop');
      this.els.cg.overlay.classList.add('is-fading-out');
      this.cgFadeOutTimer = 0.75;
      this.cgShown = false;
      this.startEndingDBetrayal();
    });
  }

  private beginPhaseTwo(): void {
    this.checkpointPhase = 2;
    this.duel.beginPhase2();
    this.pushText(this.duel.asep.x, 150, 'SECOND WIND!', '#7be0a0', 10);
    this.bramaActor.pose = 'unmasked';
    this.neutralizeAnim();
    this.clearBuffered();
    this.invalidateHudCache();
    this.setHudVisible(true);
    this.callbacks.onDuelActiveChange(true);
    this.phase = 'phase2_banner';
    this.phaseTimer = 0;
    this.popBanner('FASE 2 — BRAMA MENGAMUK', 'big');
    this.audio.playBgm('battle_intense');
    this.audio.playQtePrompt();
    this.syncActors();
    this.updateHud();
  }

  private beginPhaseThree(): void {
    this.duel.beginPhase3(this.asepActor.x, this.bramaActor.x);
    this.pushText(this.duel.asep.x, 150, 'SECOND WIND!', '#7be0a0', 10);
    this.bramaActor.pose = 'unmasked';
    this.neutralizeAnim();
    this.surniActor.x = SURNI_P3_X;
    this.surniActor.yOffset = -4;
    this.surniActor.facing = 'left';
    this.clearBuffered();
    this.heartbeatTimer = 0;
    this.vfx.criticalPulse = 0;
    this.vfx.phase3Atmosphere = true;
    this.vfx.spotlightAlpha = 0;
    this.vfx.speedlinesAlpha = 0.2;
    this.invalidateHudCache();
    this.callbacks.onEnterCinematic();
    this.setHudVisible(true);
    this.callbacks.onDuelActiveChange(true);
    this.phase = 'phase3_banner';
    this.phaseTimer = 0;
    this.popBanner('FASE 3 — AMARAH DUKA', 'big');
    this.audio.playBgm('battle_phase3');
    this.audio.playQtePrompt();
    this.syncActors();
    this.updateHud();
  }

  private updateFight(dt: number, input: Readonly<InputState>): void {
    this.decayBuffers(dt);
    this.bufferInput(input);
    const duelInput: DuelInput = {
      move: (input.right ? 1 : 0) - (input.left ? 1 : 0),
      attack: this.buffered.attack > 0,
      attackHeld: input.attackHeld,
      attackReleased: input.attackReleased,
      parry: this.buffered.parry > 0,
      dash: this.buffered.dash > 0,
      ult: this.buffered.ult > 0
    };

    if (duelInput.ult) {
      if (this.duel.canUlt()) {
        this.buffered.ult = 0;
        // Phase 3 anti-spam: after the first full-screen cut-in, the ultimate
        // keeps its cinematic arena animation but skips the screen takeover.
        if (this.duel.phase === 3 && this.duelMode === 'boss' && this.ultCutInUsedP3) {
          this.executeUlt();
        } else {
          this.startUltCutIn();
        }
        return;
      }
      if (input.ultPressed) {
        this.buffered.ult = 0;
        this.audio.playUiClick();
        const pct = Math.round((this.duel.asep.resolve / RESOLVE_MAX) * 100);
        this.pushText(this.duel.asep.x, 158, `TEKAD ${pct}%`, '#ffd875', 8);
      }
    }

    const prevState = this.duel.asep.state;
    const prevStep = this.duel.asep.step;
    const prevBuffered = this.duel.asep.buffered;

    // Phase 3 CLASH: a brief slow-motion breath lets the steel-lock land with weight.
    let fightDt = dt;
    if (this.clashSlowMoTimer > 0) {
      this.clashSlowMoTimer = Math.max(0, this.clashSlowMoTimer - dt);
      fightDt = dt * 0.4;
    }
    this.duel.update(fightDt, duelInput);

    // Surface the CLASH window when Asep's Tekad is full and Brama commits to a
    // clashable Drag-Slash / Gerhana Darah so the adu-bilah is easy to read.
    if (this.duelMode === 'boss' && this.duel.phase === 3) {
      const r = this.duel.brama;
      const clashable =
        (r.drag || r.skillKind === 'p3_desperation' || r.skillKind === 'p3_eclipse') &&
        (r.state === 'windup' || r.state === 'strike');
      this.clashPromptTimer = Math.max(0, this.clashPromptTimer - dt);
      if (clashable && this.duel.resolveReady && this.clashPromptTimer <= 0) {
        this.clashPromptTimer = 0.85;
        this.pushText(this.duel.asep.x, 136, 'CLASH! TEKAN [E / U]', '#ffe08a', 10);
        this.audio.playFinalClashPrompt();
        // Big cross-flash glinting off Brama's blade to sell the steel-lock opening.
        const gx = r.x + r.facing * 12;
        const gy = 178 + this.floorYOffset;
        this.spawnArcSlash(gx, gy, 26, 18, -1.25, 0.95, '#ffd875', '#ffffff', 3.5, r.facing, 0.22);
        this.spawnArcSlash(gx, gy, 26, 18, 1.0, -1.15, '#ff7a66', '#ffffff', 3, r.facing, 0.22);
        this.spawnRing(r.x, 192 + this.floorYOffset, 6, 30, '#ff7a66', 2, 0.3);
        this.spawnSparks(r.x, 190 + this.floorYOffset, '#ffd0c4', 6);
      }
    }

    // Clear individual buffers only when consumed by a state transition or combo queue
    if (this.duel.asep.state === 'attack' && (prevState !== 'attack' || this.duel.asep.step !== prevStep)) {
      this.buffered.attack = 0;
    } else if (this.duel.asep.buffered && !prevBuffered) {
      this.buffered.attack = 0;
    }
    if (this.duel.asep.state === 'parry' && prevState !== 'parry') {
      this.buffered.parry = 0;
    }
    if (this.duel.asep.state === 'dash' && prevState !== 'dash') {
      this.buffered.dash = 0;
    }

    // Phase 3 semi-scripted 1 HP survival heartbeat & crimson vignette
    if (this.duel.phase === 3 && this.duel.asep.hp <= 1) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = 0.85;
        this.vfx.criticalPulse = 0.95;
        this.audio.playHeartbeat();
      } else {
        this.vfx.criticalPulse = Math.max(0.38, (this.vfx.criticalPulse ?? 0.38) - dt * 0.9);
      }
    }

    this.syncActors();
    if (this.flags.endingDRoute && this.guestActors.length > 0) {
      this.animateGuests(true);
    }
    this.emitContinuousMotionVfx(dt);
    this.updateHud();

    const pending = this.duel.pending;
    if (pending === 'skirmish_victory') {
      this.startSkirmishVictory();
    } else if (pending === 'phase_break') {
      this.startPhaseBreak();
    } else if (pending === 'climax') {
      if (this.flags.endingDRoute) {
        this.startEndingDBetrayal();
      } else {
        this.startClimax();
      }
    } else if (pending === 'asep_down') {
      if (this.flags.endingDRoute) {
        this.failEndingD('duel');
      } else {
        this.startDefeat();
      }
    } else if (pending === 'phase3_finisher_prompt') {
      // Let the final impact breathe before cutting to the scripted finisher prompt.
      if (this.hitStopTimer <= 0) {
        this.startEndingBFinisherPrompt();
      }
    }
  }

  private startSkirmishVictory(): void {
    this.setHudVisible(false);
    this.callbacks.onDuelActiveChange(false);
    this.audio.playParryDeflect();
    this.audio.playBladeHit(true);
    this.audio.playHeavyImpact();
    this.hitStopTimer = 0.16;
    this.camera.shake(5.5, 0.32);
    this.vfx.flashAlpha = 0.45;
    this.vfx.flashColor = '#ffe8a8';
    this.spawnSparks(this.duel.brama.x, 194 + this.floorYOffset, '#ffd875', 22);
    this.spawnDust(this.duel.brama.x, 224 + this.floorYOffset, -this.duel.brama.facing, 6, '#d4c9b8');
    this.neutralizeAnim();
    this.asepActor.x = this.duel.asep.x;
    this.asepActor.facing = this.duel.asep.facing >= 0 ? 'right' : 'left';
    this.asepActor.anim = { sheet: 'asep_idle_battle', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.skirmishFromEnemyX = this.duel.brama.x;
    this.skirmishCollapseDustDone = false;
    this.bramaActor.x = this.skirmishFromEnemyX;
    this.bramaActor.facing = this.duel.brama.facing >= 0 ? 'right' : 'left';
    this.bramaActor.visual = 'pengawal_elit';
    this.bramaActor.anim = { sheet: 'pengawal_elit_down', frame: 0, frameWidth: 80, frameHeight: 64 };
    this.phase = 'skirmish_victory_collapse';
    this.phaseTimer = 0;
  }

  private updateSkirmishVictoryCollapse(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / 1.1);
    const fallEase = this.easeOutCubic(Math.min(1, this.phaseTimer / 0.8));
    const pushDir = this.bramaActor.facing === 'left' ? 1 : -1;

    this.bramaActor.x = Math.min(865, Math.max(475, this.skirmishFromEnemyX + pushDir * 18 * fallEase));
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.anim = {
      sheet: 'pengawal_elit_down',
      frame: Math.min(4, Math.floor(fallEase * 5)),
      frameWidth: 80,
      frameHeight: 64
    };

    if (!this.skirmishCollapseDustDone && this.phaseTimer >= 0.52) {
      this.skirmishCollapseDustDone = true;
      this.audio.playWeaponDrop();
      this.audio.playHeavyImpact();
      this.spawnDust(this.bramaActor.x, 224 + this.floorYOffset, pushDir, 7, '#d4c9b8');
      this.camera.shake(2.8, 0.18);
    }

    if (p >= 1) {
      this.bramaActor.anim = { sheet: 'pengawal_elit_down', frame: 4, frameWidth: 80, frameHeight: 64 };
      this.phase = 'skirmish_victory_dialogue';
      this.dialogue.start(getKoridorGuardVictoryLines(this.flags), () => {
        const done = this.onSkirmishComplete;
        const finalX = this.asepActor.x;
        this.transition.start(
          () => {
            this.reset();
            done?.(finalX);
          },
          { fadeOut: 0.2, hold: 0.05, fadeIn: 0.24 }
        );
      });
    }
  }

  private startUltCutIn(): void {
    this.phase = 'cutin_ult';
    this.phaseTimer = 0;
    this.setHudVisible(false);
    const p3 = this.duel.phase === 3 && this.duelMode === 'boss';
    if (p3) {
      this.ultCutInUsedP3 = true;
      // Crimson-grey tragic spotlight: the grief-fuelled butcher's charge.
      this.vfx.spotlightAlpha = 0.8;
      this.vfx.spotlightX = this.duel.asep.x;
      this.vfx.speedlinesAlpha = 0.95;
      this.vfx.flashAlpha = 0.82;
      this.vfx.flashColor = '#8c1f2e';
      this.spawnRing(this.duel.asep.x, 190 + this.floorYOffset, 8, 54, '#c23b4a', 4, 0.6);
      this.spawnRing(this.duel.asep.x, 190 + this.floorYOffset, 6, 34, '#6f6a72', 2.5, 0.5);
      this.spawnSparks(this.duel.asep.x, 196 + this.floorYOffset, '#e06a6a', 22);
      this.spawnSparks(this.duel.asep.x, 200 + this.floorYOffset, '#8a858f', 10);
      this.audio.playCutInDrop();
      this.audio.playQteSuccess();
      this.audio.playSkillBurst();
      this.audio.playSwordClash();
      this.showCutIn({
        cg: 'cutin_tekad',
        title: 'TEBASAN AMARAH DUKA',
        shout: 'INI SEMUA SALAHMU!!',
        side: 'left',
        theme: 'crimson',
        mood: 'freeze'
      });
      return;
    }
    // Snappy Super-Freeze: the arena freezes under a hard spotlight on Asep's stance.
    this.vfx.spotlightAlpha = 0.78;
    this.vfx.spotlightX = this.duel.asep.x;
    this.vfx.speedlinesAlpha = 0.95;
    this.vfx.flashAlpha = 0.85;
    this.vfx.flashColor = '#ffd875';
    this.spawnRing(this.duel.asep.x, 190 + this.floorYOffset, 8, 50, '#fff3c4', 4, 0.6);
    this.spawnSparks(this.duel.asep.x, 196 + this.floorYOffset, '#ffe9a8', 18);
    this.audio.playCutInDrop();
    this.audio.playQteSuccess();
    this.audio.playSkillBurst();
    this.audio.playSwordClash();
    this.showCutIn({
      cg: 'cutin_tekad',
      title: 'TEBASAN SURYA PUNGKASAN',
      shout: 'KILAT SURYA MEMBELAH GELAP!!',
      side: 'left',
      theme: 'gold',
      mood: 'freeze'
    });
  }

  private executeUlt(): void {
    this.duel.performUlt();
    this.phase = 'fight';
    this.setHudVisible(true);
    const p3 = this.duel.phase === 3 && this.duelMode === 'boss';
    this.vfx.speedlinesAlpha = p3 ? 0.62 : 0.55;
    this.vfx.spotlightAlpha = p3 ? 0.5 : 0.42;
    this.vfx.spotlightX = (this.duel.asep.x + this.duel.brama.x) * 0.5;
    if (p3) {
      this.vfx.flashAlpha = Math.max(this.vfx.flashAlpha, 0.45);
      this.vfx.flashColor = '#8c1f2e';
      this.spawnRing(this.duel.asep.x, 192 + this.floorYOffset, 8, 48, '#c23b4a', 3.5, 0.4);
      this.spawnSparks(this.duel.asep.x, 196 + this.floorYOffset, '#e06a6a', 18);
      this.pushText(this.duel.asep.x, 150, 'AMARAH DUKA!', '#e06a6a', 11);
    }
    this.camera.pulseZoom(1.14, 1.35);
    this.syncActors();
    this.updateHud();
  }

  private startBossSuperFreeze(): void {
    this.phase = 'cutin_boss_ult';
    this.phaseTimer = 0;
    this.setHudVisible(false);
    // Boss Super-Freeze: red-black freeze that warns the player to Dash / Parry / CLASH.
    this.vfx.spotlightAlpha = 0.82;
    this.vfx.spotlightX = this.duel.brama.x;
    this.vfx.speedlinesAlpha = 0.95;
    this.vfx.flashAlpha = 0.7;
    this.vfx.flashColor = '#ff2b40';
    this.spawnRing(this.duel.brama.x, 190 + this.floorYOffset, 10, 58, '#ff5b5b', 4.5, 0.6);
    this.spawnDirectionalSparks(this.duel.brama.x, 194 + this.floorYOffset, -1, '#ff4d5a', 20);
    this.audio.playTelegraphGlint(true);
    this.audio.playQtePrompt();
    this.audio.playSkillBurst();
    this.showCutIn({
      cg: 'brama_berserk',
      title: 'GERHANA DARAH',
      shout: 'BERSIAPLAH... BADAI BAJA DATANG!',
      side: 'right',
      theme: 'crimson',
      mood: 'boss'
    });
  }

  private resumeFromBossSuperFreeze(): void {
    this.phase = 'fight';
    this.setHudVisible(true);
    this.clearBuffered();
    this.vfx.spotlightAlpha = 0.6;
    this.vfx.speedlinesAlpha = 0.3;
    this.camera.pulseZoom(1.08, 0.32);
    this.popBanner('AWAS! DASH / TANGKIS / CLASH', 'miss');
    this.syncActors();
    this.updateHud();
  }

  private startPhaseBreak(): void {
    this.phase = 'cutin_helm';
    this.phaseTimer = 0;
    this.setHudVisible(false);
    this.callbacks.onDuelActiveChange(false);
    this.flags.bramaUnmasked = true;
    this.bramaActor.pose = 'unmasked';
    this.bramaActor.alert = false;
    this.bramaActor.flash = 0;
    this.audio.playCutInDrop();
    this.audio.playArmorShatter();
    this.audio.playHeavyImpact();
    this.vfx.flashAlpha = 1;
    this.vfx.flashColor = '#ffe6dc';
    this.vfx.speedlinesAlpha = 0.7;
    this.hitStopTimer = 0.18;
    this.camera.shake(7, 0.5);
    this.spawnSparks(this.duel.brama.x, 180, '#ffd875', 30);
    this.showCutIn({
      cg: 'cutin_helm_pecah',
      title: 'HELM PECAH!',
      shout: 'KURANG AJAR... KAU PECAHKAN HELMKU?!',
      side: 'right',
      theme: 'crimson'
    });
  }

  private startUnmaskAct(): void {
    this.phase = 'unmask_act';
    this.phaseTimer = 0;
    this.unmaskRoarBurstDone = false;
    this.vfx.speedlinesAlpha = 0;
    this.neutralizeAnim();
    this.unmaskFromX = this.duel.brama.x;
    this.bramaActor.x = this.unmaskFromX;
    this.bramaActor.pose = 'unmasked';
    this.bramaActor.darkAura = true;
    this.asepActor.x = this.duel.asep.x;
    this.asepActor.facing = this.bramaActor.x >= this.asepActor.x ? 'right' : 'left';
    this.bramaActor.facing = this.asepActor.facing === 'right' ? 'left' : 'right';

    // Shattered helmet pieces scatter onto the Balairung marble
    const dir = this.bramaActor.facing === 'left' ? 1 : -1;
    this.spawnProp('helmet_shard', this.unmaskFromX, 184, dir * 75, -155, 11);
    this.spawnProp('helmet_shard', this.unmaskFromX + 4, 186, dir * 42, -190, -14);
    this.spawnProp('helmet_shard', this.unmaskFromX - 4, 188, -dir * 38, -135, 9);
    this.spawnDust(this.unmaskFromX, 224, dir, 6, '#9e1124');
    this.camera.pulseZoom(1.06, 0.45);
    this.audio.playArmorShatter();
  }

  private updateUnmaskAct(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / UNMASK_ACT_TIME);
    const slideP = Math.min(1, p / 0.45);
    const eased = this.easeOutCubic(slideP);
    const pushDir = this.bramaActor.facing === 'left' ? 1 : -1;
    const targetX = Math.max(ARENA_MIN_X + 20, Math.min(ARENA_MAX_X - 20, this.unmaskFromX + pushDir * 28));

    this.bramaActor.x = this.unmaskFromX + (targetX - this.unmaskFromX) * eased;
    this.bramaActor.lean = 0;
    this.bramaActor.yOffset = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.darkAura = true;
    let enrageFrame = 0;
    if (p < 0.15) {
      enrageFrame = 0;
    } else if (p < 0.3) {
      enrageFrame = 1;
    } else if (p < 0.45) {
      enrageFrame = 2;
    } else if (p < 0.65) {
      enrageFrame = 3;
    } else if (p < 0.84) {
      enrageFrame = 4;
    } else {
      enrageFrame = 5;
    }
    this.bramaActor.anim = {
      sheet: 'brama_p2_enrage',
      frame: enrageFrame,
      frameWidth: 80,
      frameHeight: 64
    };

    if (!this.unmaskRoarBurstDone && p >= 0.5) {
      this.unmaskRoarBurstDone = true;
      this.audio.playHeavyImpact();
      this.spawnRing(this.bramaActor.x, 194, 8, 58, '#ff3b4a', 3.5, 0.36);
      this.spawnDust(this.bramaActor.x, 224, pushDir, 10, '#7a1b2c');
      this.vfx.flashAlpha = 0.42;
      this.vfx.flashColor = '#ff3b4a';
      this.camera.shake(6, 0.35);
    }

    this.asepActor.lean = 0;
    this.asepActor.yOffset = 0;
    this.asepActor.anim = {
      sheet: 'asep_idle_battle',
      frame: Math.floor(this.elapsed * 5.5) % 8,
      frameWidth: 64,
      frameHeight: 64
    };
    this.surniActor.anim = {
      sheet: 'surni_idle_battle',
      frame: Math.floor(this.elapsed * 4.5) % 8,
      frameWidth: 64,
      frameHeight: 64
    };

    if (p >= 1) {
      this.duel.brama.x = this.bramaActor.x;
      this.phase = 'unmask_dialogue';
      this.bramaActor.lean = 0;
      this.bramaActor.scaleX = 1;
      this.bramaActor.scaleY = 1;
      this.dialogue.start(getBattleUnmaskLines(this.flags), () => this.beginPhaseTwo());
    }
  }

  private startClimax(): void {
    this.phase = 'climax';
    this.phaseTimer = 0;
    this.climaxClashed = false;
    this.climaxSwordDropped = false;
    this.climaxBramaLandingDone = false;
    this.climaxFromAsep = this.asepActor.x;
    this.climaxFromBrama = this.bramaActor.x;
    this.climaxSurniFromX = this.surniActor.x;
    this.flags.bramaUnmasked = true;
    this.setHudVisible(false);
    this.callbacks.onDuelActiveChange(false);
    this.vfx.speedlinesAlpha = 0.75;
    this.audio.playQtePrompt();
    this.neutralizeAnim();
    this.bramaActor.pose = 'unmasked';
    this.bramaActor.darkAura = true;
    this.popBanner('ADU PEDANG PENENTU...', 'big');
  }

  private updateClimax(dt: number): void {
    this.phaseTimer += dt;

    if (!this.climaxClashed) {
      const p = Math.min(1, this.phaseTimer / CLIMAX_CHARGE_TIME);
      const eased = this.easeInOutSine(p);

      this.asepActor.x = this.climaxFromAsep + (FINAL_ASEP_X - this.climaxFromAsep) * eased;
      this.bramaActor.x =
        this.climaxFromBrama + (FINAL_BRAMA_X - this.climaxFromBrama) * eased;
      this.asepActor.facing = 'right';
      this.bramaActor.facing = 'left';
      this.surniActor.anim = {
        sheet: 'surni_idle_battle',
        frame: Math.floor(this.elapsed * 4.5) % 8,
        frameWidth: 64,
        frameHeight: 64
      };

      if (p < 0.84) {
        this.applyCutsceneRun(this.asepActor, dt, 13, 0.16, '#e2d7c5');
        this.applyCutsceneRun(this.bramaActor, dt, 12, 0.16, '#9e1124');
      } else {
        const preFrame = p < 0.94 ? 2 : 3;
        this.asepActor.yOffset = 0;
        this.asepActor.lean = 0;
        this.asepActor.scaleX = 1;
        this.asepActor.scaleY = 1;
        this.asepActor.anim = { sheet: 'asep_atk3', frame: preFrame, frameWidth: 64, frameHeight: 64 };
        this.bramaActor.yOffset = 0;
        this.bramaActor.lean = 0;
        this.bramaActor.scaleX = 1;
        this.bramaActor.scaleY = 1;
        this.bramaActor.anim = { sheet: 'brama_p2_slam', frame: preFrame, frameWidth: 80, frameHeight: 64 };
      }

      if (p >= 1) {
        this.climaxClashed = true;
        this.asepActor.yOffset = 0;
        this.asepActor.lean = 0;
        this.asepActor.anim = { sheet: 'asep_atk3', frame: 4, frameWidth: 64, frameHeight: 64 };
        this.bramaActor.yOffset = 0;
        this.bramaActor.lean = 0;
        this.bramaActor.anim = { sheet: 'brama_p2_stagger', frame: 0, frameWidth: 80, frameHeight: 64 };
        this.audio.playSwordClash();
        this.audio.playHeavyImpact();
        this.audio.playHelmetClang();
        this.vfx.impactFlashFrames = 2;
        this.vfx.impactFlashColor = '#ffffff';
        this.vfx.flashAlpha = 0.9;
        this.vfx.flashColor = '#ffffff';
        this.spawnArcSlash(442, 192, 36, 26, -1.2, 0.9, '#ffd875', '#ffffff', 7, 1, 0.28);
        this.spawnArcSlash(442, 192, 34, 24, -1.1, 0.9, '#ff6a74', '#ffffff', 6, -1, 0.28);
        this.spawnRing(442, 192, 6, 48, '#fff7d6', 3, 0.3);
        this.spawnSparks(442, 192, '#ffd875', 42);
        this.spawnDust(442, 224, 1, 6, '#e2d7c5');
        this.camera.pulseZoom(1.1, 0.38);
        this.camera.shake(7, 0.45);
        this.hitStopTimer = 0.22;
        this.vfx.speedlinesAlpha = 0.22;
      }
      return;
    }

    // Stage 2: Brama staggers back, drops his sword, and collapses onto one knee while Surni rushes closer
    const postT = this.phaseTimer - CLIMAX_CHARGE_TIME;
    const postDur = CLIMAX_TOTAL_TIME - CLIMAX_CHARGE_TIME;
    const p2 = Math.min(1, postT / postDur);

    if (!this.climaxSwordDropped && postT >= 0.08) {
      this.climaxSwordDropped = true;
      this.audio.playWeaponDrop();
      this.spawnProp('brama_sword', FINAL_BRAMA_X + 8, 196, 86, -145, 13);
    }

    // Brama is thrown backward and lands flat supine on the marble floor
    const staggerP = Math.min(1, postT / 0.85);
    const staggerEase = this.easeOutCubic(staggerP);
    this.bramaActor.x = FINAL_BRAMA_X + (FINAL_BRAMA_KNEEL_X - FINAL_BRAMA_X) * staggerEase;
    const fallP = Math.max(0, Math.min(1, (postT - 0.12) / 0.88));
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.anim = {
      sheet: 'brama_p2_down',
      frame: Math.min(4, Math.floor(fallP * 5)),
      frameWidth: 80,
      frameHeight: 64
    };
    this.bramaActor.darkAura = postT < 0.7;
    if (!this.climaxBramaLandingDone && fallP >= 0.52) {
      this.climaxBramaLandingDone = true;
      this.audio.playHeavyImpact();
      this.spawnDust(this.bramaActor.x, 224, 1, 8, '#d4c9b8');
      this.camera.shake(3.2, 0.2);
    }

    // Surni runs smoothly closer in concern
    const surniP = Math.max(0, Math.min(1, (postT - 0.25) / 1.45));
    const surniEase = this.easeInOutSine(surniP);
    this.surniActor.x = this.climaxSurniFromX + (SURNI_CLIMAX_X - this.climaxSurniFromX) * surniEase;
    this.surniActor.facing = 'left';
    if (surniP > 0 && surniP < 0.94) {
      this.applyCutsceneRun(this.surniActor, dt, 13, 0.11, '#dfd6c8');
    } else {
      this.surniActor.yOffset = 0;
      this.surniActor.lean = 0;
      this.surniActor.scaleX = 1;
      this.surniActor.scaleY = 1;
      this.surniActor.anim = {
        sheet: 'surni_idle_battle',
        frame: Math.floor(this.elapsed * 4.5) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    }

    // Asep catches his breath facing Brama
    this.asepActor.x = FINAL_ASEP_X;
    this.asepActor.lean = 0;
    this.asepActor.yOffset = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    this.asepActor.anim = {
      sheet: 'asep_idle_battle',
      frame: Math.floor(this.elapsed * 6) % 8,
      frameWidth: 64,
      frameHeight: 64
    };
    this.vfx.speedlinesAlpha = Math.max(0.15, 0.22 * (1 - p2));

    if (this.phaseTimer >= CLIMAX_TOTAL_TIME) {
      this.openFinalChoiceDialogue();
    }
  }

  private startDefeat(): void {
    this.phase = 'defeat_wait';
    this.phaseTimer = 0;
    this.defeatGolokDropped = false;
    this.defeatLandingDustDone = false;
    this.defeatFromBramaX = this.duel.brama.x;
    this.audio.stopBgm();
    this.audio.playHeavyImpact();
    this.vfx.flashAlpha = 0.6;
    this.vfx.flashColor = '#ff5a4a';
    this.hitStopTimer = 0.2;
    this.camera.shake(6, 0.4);
    this.popBanner('ASEP TERJATUH', 'miss');
  }

  private updateDefeatWait(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / DEFEAT_WAIT_TIME);

    if (!this.defeatGolokDropped && this.phaseTimer >= 0.14) {
      this.defeatGolokDropped = true;
      this.audio.playWeaponDrop();
      this.spawnProp('asep_golok', this.asepActor.x + 4, 204 + this.floorYOffset, -36, -110, -10);
    }

    // Asep is thrown back and collapses flat supine onto the marble floor
    const fallEase = this.easeOutCubic(Math.min(1, this.phaseTimer / 0.85));
    this.asepActor.lean = 0;
    this.asepActor.yOffset = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    this.asepActor.anim = {
      sheet: 'asep_down',
      frame: Math.min(4, Math.floor(fallEase * 5)),
      frameWidth: 64,
      frameHeight: 64
    };
    if (!this.defeatLandingDustDone && fallEase >= 0.55) {
      this.defeatLandingDustDone = true;
      this.spawnDust(this.asepActor.x, 224 + this.floorYOffset, -1, 7, '#d4c9b8');
      this.camera.shake(2.5, 0.16);
    }
    this.surniActor.anim = {
      sheet: 'surni_idle_battle',
      frame: Math.floor(this.elapsed * 4.5) % 8,
      frameWidth: 64,
      frameHeight: 64
    };

    // Enemy takes calm steps forward
    const stepP = Math.max(0, Math.min(1, (this.phaseTimer - 0.35) / 0.9));
    const stepEase = this.easeInOutSine(stepP);
    const dir = this.asepActor.x >= this.defeatFromBramaX ? 1 : -1;
    const minBound = this.duel.arenaMinX + 20;
    const maxBound = this.duel.arenaMaxX - 20;
    const targetRX = Math.max(minBound, Math.min(maxBound, this.defeatFromBramaX + dir * 24));
    this.bramaActor.x = this.defeatFromBramaX + (targetRX - this.defeatFromBramaX) * stepEase;
    this.bramaActor.facing = dir >= 0 ? 'right' : 'left';
    this.bramaActor.alert = false;
    this.bramaActor.glint = undefined;
    this.bramaActor.flash = 0;
    if (this.duelMode === 'skirmish') {
      const isStepping = stepP > 0 && stepP < 0.92;
      this.bramaActor.visual = 'pengawal_elit';
      this.bramaActor.lean = 0;
      this.bramaActor.yOffset = 0;
      this.bramaActor.scaleX = 1;
      this.bramaActor.scaleY = 1;
      this.bramaActor.anim = {
        sheet: isStepping ? 'pengawal_elit_walk' : 'pengawal_elit_idle',
        frame: Math.floor(this.elapsed * (isStepping ? 8.5 : 6.5)) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
    } else if (stepP > 0 && stepP < 0.92) {
      this.applyCutsceneRun(this.bramaActor, dt, 9, 0.08, '#cfc3b0');
    } else {
      this.bramaActor.yOffset = 0;
      this.bramaActor.lean = 0;
      this.bramaActor.scaleX = 1;
      this.bramaActor.scaleY = 1;
      this.bramaActor.anim = {
        sheet: this.flags.bramaUnmasked ? 'brama_p2_idle' : 'brama_p1_idle',
        frame: Math.floor(this.elapsed * 4.5) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
    }

    if (p >= 1) {
      this.phase = 'defeat_panel';
      this.setHudVisible(false);
      this.callbacks.onDuelActiveChange(false);
      this.els.duel.defeatPanel.hidden = false;
      this.els.duel.retryButton.focus({ preventScroll: true });
    }
  }

  private retryDuel(): void {
    if (this.phase !== 'defeat_panel') {
      return;
    }
    this.els.duel.defeatPanel.hidden = true;
    this.audio.playChoiceConfirm();
    if (this.duelMode === 'skirmish') {
      const done = this.onSkirmishComplete;
      if (done) {
        this.startKoridorSkirmish(this.flags, 600, done);
      }
      return;
    }
    const phase = this.checkpointPhase;
    this.vfx.props = [];
    this.vfx.spotlightAlpha = 0;
    this.asepActor.x = 380;
    this.bramaActor.x = 520;
    this.bramaActor.pose = phase === 2 ? 'unmasked' : 'idle';
    this.neutralizeAnim();
    this.beginFight(phase);
  }

  private acceptDefeat(): void {
    if (this.phase !== 'defeat_panel') {
      return;
    }
    this.els.duel.defeatPanel.hidden = true;
    this.audio.playChoiceConfirm();
    this.endingAFromDefeat = true;
    this.phase = 'defeat_dialogue';
    this.neutralizeAnim();
    this.asepActor.yOffset = 0;
    this.asepActor.lean = 0;
    this.asepActor.anim = { sheet: 'asep_down', frame: 4, frameWidth: 64, frameHeight: 64 };
    this.dialogue.start(getDefeatLines(), () => this.startEndingA());
  }

  // ------------------------------------------------------------------ actor sync

  private syncActors(): void {
    const a = this.duel.asep;
    const r = this.duel.brama;
    const t = this.elapsed;

    // --- Asep
    const ac = this.asepActor;
    ac.hidden = false;
    ac.x = a.x;
    ac.facing = a.facing >= 0 ? 'right' : 'left';
    ac.pose = 'idle';
    ac.anim = undefined;
    ac.lean = 0;
    ac.scaleX = 1;
    ac.scaleY = 1;
    ac.shiftX = 0;
    ac.flash = 0;
    ac.flashColor = '#ffffff';
    ac.glint = undefined;
    ac.darkAura = false;
    ac.tekadAura = a.buffTimer > 0;
    ac.alpha = undefined;
    ac.yOffset = 0;

    switch (a.state) {
      case 'idle':
        if (a.moving) {
          ac.anim = {
            sheet: 'asep_run',
            frame: Math.floor(t * (a.buffTimer > 0 ? 15 : 12)) % 8,
            frameWidth: 64,
            frameHeight: 64
          };
        } else {
          const p3Critical = this.duel.phase === 3 && a.hp <= 1;
          const idleSheet =
            this.duel.phase === 3
              ? p3Critical
                ? 'asep_p3_critical_idle'
                : 'asep_p3_idle'
              : 'asep_idle_battle';
          ac.anim = {
            sheet: idleSheet,
            frame: Math.floor(t * (p3Critical ? 6.5 : a.buffTimer > 0 ? 10 : 8)) % 8,
            frameWidth: 64,
            frameHeight: 64
          };
          if (p3Critical) {
            ac.flash = 0.06 + 0.05 * Math.abs(Math.sin(t * 5));
            ac.flashColor = '#7d1f2e';
          }
        }
        break;
      case 'attack': {
        const p3 = this.duel.phase === 3 && this.duelMode === 'boss';
        const combo = p3 ? P3_COMBO : COMBO;
        const s = combo[Math.max(0, a.step - 1)];
        const isHeavy = a.step === combo.length;
        const activeStart = s.windup;
        const activeEnd = s.windup + s.active;
        const inPeak = a.t >= activeStart && a.t <= activeEnd;
        const sheet =
          p3 && isHeavy
            ? 'asep_p3_atk4'
            : a.step === 1
              ? 'asep_atk1'
              : a.step === 2
                ? 'asep_atk2'
                : 'asep_atk3';
        let frame = 0;
        if (p3 && isHeavy) {
          if (a.t < activeStart) {
            frame = Math.min(2, Math.floor((a.t / Math.max(0.01, s.windup)) * 3));
          } else if (a.t < activeEnd) {
            frame = 3 + Math.min(1, Math.floor(((a.t - activeStart) / Math.max(0.01, s.active)) * 2));
          } else {
            frame = 5 + Math.min(2, Math.floor(((a.t - activeEnd) / Math.max(0.01, s.recover)) * 3));
          }
        } else if (isHeavy) {
          if (a.t < activeStart) {
            frame = Math.min(2, Math.floor((a.t / Math.max(0.01, s.windup)) * 3));
          } else if (a.t < activeEnd) {
            frame = 3 + Math.min(2, Math.floor(((a.t - activeStart) / Math.max(0.01, s.active)) * 3));
          } else {
            frame = 6 + Math.min(3, Math.floor(((a.t - activeEnd) / Math.max(0.01, s.recover)) * 4));
          }
        } else {
          if (a.t < activeStart) {
            frame = Math.min(1, Math.floor((a.t / Math.max(0.01, s.windup)) * 2));
          } else if (a.t < activeEnd) {
            frame = 2 + Math.min(2, Math.floor(((a.t - activeStart) / Math.max(0.01, s.active)) * 3));
          } else {
            frame = 5 + Math.min(2, Math.floor(((a.t - activeEnd) / Math.max(0.01, s.recover)) * 3));
          }
        }
        ac.anim = { sheet, frame, frameWidth: 64, frameHeight: 64 };

        // Subtle pixel-safe punch (the sprite sheet already carries full body poses & smears!)
        if (inPeak) {
          ac.shiftX = isHeavy ? 4 : 2;
          ac.scaleX = isHeavy ? 1.05 : 1.03;
          ac.scaleY = isHeavy ? 0.96 : 0.98;
        }
        break;
      }
      case 'parry': {
        const active = a.t <= PARRY_ACTIVE;
        const recoverP = Math.min(0.999, Math.max(0, (a.t - PARRY_ACTIVE) / Math.max(0.01, 0.5 - PARRY_ACTIVE)));
        ac.anim = {
          sheet: 'asep_parry',
          frame: active ? Math.min(3, Math.floor((a.t / Math.max(0.01, PARRY_ACTIVE)) * 4)) : 4 + Math.floor(recoverP * 4),
          frameWidth: 64,
          frameHeight: 64
        };
        ac.flash = active ? 0.18 + 0.14 * Math.sin(t * 40) : 0;
        ac.flashColor = '#ffe08a';
        break;
      }
      case 'riposte': {
        const p = Math.min(0.999, a.t / RIPOSTE_TIME);
        let frame = 0;
        if (a.t < 0.05) {
          frame = 0;
        } else if (a.t < 0.14) {
          frame = 1 + Math.min(2, Math.floor(((a.t - 0.05) / 0.09) * 3));
        } else {
          frame = 4 + Math.min(3, Math.floor(((a.t - 0.14) / Math.max(0.01, RIPOSTE_TIME - 0.14)) * 4));
        }
        ac.anim = { sheet: 'asep_riposte', frame, frameWidth: 64, frameHeight: 64 };
        ac.shiftX = p < 0.2 ? 0 : 4 * (1 - p * 0.5);
        ac.flash = p < 0.35 ? 0.28 : 0;
        ac.flashColor = '#fff3c4';
        break;
      }
      case 'dash': {
        const p = Math.min(0.999, a.t / DASH_TIME);
        ac.anim = { sheet: 'asep_dash', frame: Math.floor(p * 8), frameWidth: 64, frameHeight: 64 };
        ac.alpha = 0.85;
        break;
      }
      case 'hurt': {
        const p = Math.min(0.999, a.t / 0.32);
        ac.anim = { sheet: 'asep_hurt', frame: Math.floor(p * 6), frameWidth: 64, frameHeight: 64 };
        ac.flash = 0.65 * (1 - p * 0.6);
        break;
      }
      case 'special': {
        // 12-frame choreography synced to Dash-In (0), 5-Hit Flurry (1..5), Coil/Apex (6..7), Finisher (8..9), Rise (10..11)
        let frame = 0;
        if (a.t < 0.18) {
          frame = 0;
        } else if (a.t < 0.82) {
          frame = Math.min(5, 1 + Math.floor(((a.t - 0.18) / 0.64) * 5));
        } else if (a.t < 0.94) {
          frame = 6;
        } else if (a.t < 1.01) {
          frame = 7;
        } else if (a.t < 1.18) {
          frame = 8;
        } else if (a.t < 1.28) {
          frame = 9;
        } else if (a.t < 1.38) {
          frame = 10;
        } else {
          frame = 11;
        }
        ac.anim = { sheet: 'asep_special', frame, frameWidth: 64, frameHeight: 64 };
        ac.shiftX = frame === 8 ? 5 : frame >= 1 && frame <= 5 ? 3 : 0;
        ac.flash = frame === 8 ? 0.38 : frame >= 1 && frame <= 5 ? 0.14 : 0;
        ac.flashColor = frame === 8 ? '#fff3c4' : '#9ec8ff';
        break;
      }
      case 'skill1': {
        // Frame order follows the sheet's real beats: charge-scrape (0-1) -> lightning
        // dash-through blur (2-3) while the iaido slide runs -> delayed cross-cut (4) at the
        // 0.36s slash -> rising/down follow-through (5-6) -> low settle & recovery (7-8).
        // This keeps the white-gold cross-cut frame and its flash on the actual hit.
        const duration = SKILL1_TIME;
        let frame: number;
        if (a.t < duration * 0.16) {
          frame = 0;
        } else if (a.t < duration * 0.29) {
          frame = 1;
        } else if (a.t < duration * 0.43) {
          frame = 2;
        } else if (a.t < duration * 0.57) {
          frame = 3;
        } else if (a.t < duration * 0.79) {
          frame = 4;
        } else if (a.t < duration * 0.875) {
          frame = 5;
        } else if (a.t < duration * 0.93) {
          frame = 6;
        } else if (a.t < duration * 0.99) {
          frame = 7;
        } else {
          frame = 8;
        }
        ac.anim = { sheet: 'asep_skill_kilat', frame, frameWidth: 64, frameHeight: 64 };
        ac.alpha = a.t >= duration * 0.29 && a.t <= duration * 0.57 ? 0.65 : 1;
        ac.flash = a.t >= 0.34 && a.t <= 0.44 ? 0.35 : 0.12;
        ac.flashColor = a.t >= 0.34 ? '#ffd875' : '#7ec4ff';
        break;
      }
      case 'skill2': {
        const p = Math.min(0.999, a.t / SKILL2_TIME);
        const frame = Math.floor(p * 8);
        ac.anim = { sheet: 'asep_skill_wave', frame, frameWidth: 64, frameHeight: 64 };
        ac.shiftX = frame >= 2 && frame <= 4 ? 4 : 0;
        ac.flash = frame === 2 || frame === 3 ? 0.28 : 0;
        ac.flashColor = '#ffe9a8';
        break;
      }
      case 'charge': {
        ac.anim = { sheet: 'asep_skill_wave', frame: 0, frameWidth: 64, frameHeight: 64 };
        ac.glint = {
          color: '#ffe9a8',
          intensity: 0.55 + 0.35 * Math.abs(Math.sin(t * 18)),
          offsetX: 16,
          offsetY: -28
        };
        ac.flash = 0.1 + 0.08 * Math.abs(Math.sin(t * 24));
        ac.flashColor = '#ffe9a8';
        break;
      }
      case 'ult': {
        const p3 = this.duel.phase === 3 && this.duelMode === 'boss';
        if (p3) {
          // Amarah Duka butcher flurry (10 frames): charge (0-1) -> wild cuts (2-6)
          // -> overhead coil (7) -> floor-shatter finisher (8) -> spent recovery (9).
          let frame = 0;
          if (a.t < 0.12) {
            frame = 0;
          } else if (a.t < 0.24) {
            frame = 1;
          } else if (a.t < 0.92) {
            frame = 2 + Math.min(4, Math.floor(((a.t - 0.24) / 0.68) * 5));
          } else if (a.t < 1.18) {
            frame = 7;
          } else if (a.t < 1.42) {
            frame = 8;
          } else {
            frame = 9;
          }
          ac.anim = { sheet: 'asep_p3_ult_duka', frame, frameWidth: 64, frameHeight: 64 };
          ac.hidden = a.t > 0.12 && a.t < 0.2;
          ac.shiftX = frame === 8 ? 6 : frame >= 2 && frame <= 6 ? 3 : 0;
          ac.flash = frame === 8 ? 0.5 : frame >= 2 && frame <= 6 ? 0.2 : 0;
          ac.flashColor = frame === 8 ? '#ffd0c8' : '#c23b4a';
          break;
        }
        const p = Math.min(0.999, a.t / ULT_TIME);
        let frame = 0;
        if (a.t < 0.12) {
          frame = Math.floor((a.t / 0.12) * 2);
        } else if (a.t < 0.24) {
          frame = 2 + Math.floor(((a.t - 0.12) / 0.12) * 2);
        } else if (a.t < 1.02) {
          frame = 4 + Math.min(4, Math.floor(((a.t - 0.24) / 0.78) * 5));
        } else if (a.t < 1.22) {
          frame = 9;
        } else if (a.t < 1.44) {
          frame = a.t < 1.34 ? 10 : 11;
        } else {
          frame = p < 0.93 ? 12 : 13;
        }
        ac.anim = { sheet: 'asep_ult_surya', frame, frameWidth: 64, frameHeight: 64 };
        ac.hidden = a.t > 0.12 && a.t < 0.22;
        ac.shiftX = frame === 10 ? 5 : frame >= 4 && frame <= 8 ? 3 : 0;
        ac.flash = frame === 10 ? 0.45 : frame >= 4 && frame <= 8 ? 0.18 : 0;
        ac.flashColor = frame === 10 ? '#fff7d6' : '#7ec4ff';
        break;
      }
      case 'followup': {
        // Tebasan Silang Ganda: fast lunge -> two gold-red cross cuts -> settle.
        let frame = 0;
        if (a.t < 0.06) {
          frame = 0;
        } else if (a.t < 0.16) {
          frame = 1;
        } else if (a.t < 0.24) {
          frame = 2;
        } else if (a.t < 0.34) {
          frame = 3;
        } else if (a.t < 0.44) {
          frame = 4;
        } else if (a.t < 0.5) {
          frame = 5;
        } else {
          frame = 6;
        }
        ac.anim = { sheet: 'asep_p3_followup', frame, frameWidth: 64, frameHeight: 64 };
        ac.shiftX = frame === 1 || frame === 3 ? 5 : frame === 2 || frame === 4 ? 3 : 0;
        ac.flash = frame === 1 || frame === 3 ? 0.34 : 0;
        ac.flashColor = frame === 3 ? '#ffb0a8' : '#ffe0a0';
        break;
      }
      case 'down': {
        const p = Math.min(0.999, a.t / 0.6);
        ac.anim = { sheet: 'asep_down', frame: Math.min(4, Math.floor(p * 5)), frameWidth: 64, frameHeight: 64 };
        break;
      }
    }
    if (a.invuln > 0 && (a.state === 'idle' || a.state === 'hurt' || a.state === 'attack')) {
      ac.alpha = Math.floor(t * 18) % 2 === 0 ? 0.5 : 1;
    }

    // --- Enemy (Brama or Pengawal Elit)
    const rc = this.bramaActor;
    const isSkirmish = this.duelMode === 'skirmish';
    const isPhase2 = !isSkirmish && (this.duel.phase >= 2 || this.flags.bramaUnmasked);
    const isPhase3 = !isSkirmish && this.duel.phase === 3;
    const attackKind = this.duel.getBramaAttackKind();
    rc.x = r.x;
    rc.facing = r.facing >= 0 ? 'right' : 'left';
    rc.visual = isSkirmish ? 'pengawal_elit' : 'brama';
    rc.pose = isPhase2 ? 'unmasked' : 'idle';
    rc.anim = undefined;
    rc.lean = 0;
    rc.scaleX = 1;
    rc.scaleY = 1;
    rc.shiftX = 0;
    rc.flash = 0;
    rc.flashColor = '#ffffff';
    rc.glint = undefined;
    rc.darkAura = isPhase2;
    rc.alert = false;
    rc.alpha = undefined;
    rc.yOffset = 0;

    if (isSkirmish) {
      switch (r.state) {
        case 'idle':
          rc.anim = {
            sheet: r.moving ? 'pengawal_elit_walk' : 'pengawal_elit_idle',
            frame: Math.floor(t * (r.moving ? 9.5 : 7.5)) % 8,
            frameWidth: 80,
            frameHeight: 64
          };
          break;
        case 'windup': {
          const p = Math.min(0.999, r.t / Math.max(0.05, this.duel.bramaWindupTime()));
          rc.anim = { sheet: 'pengawal_elit_windup', frame: Math.floor(p * 8), frameWidth: 80, frameHeight: 64 };
          rc.shiftX = -3 * p;
          rc.flash = 0.14 + 0.22 * Math.abs(Math.sin(t * 30));
          rc.flashColor = '#ffd875';
          rc.glint = { color: '#ffe08a', intensity: 0.45 + 0.55 * p, offsetX: 20, offsetY: -36 + 14 * p };
          break;
        }
        case 'strike': {
          const p = Math.min(0.999, r.t / 0.12);
          rc.anim = { sheet: 'pengawal_elit_thrust', frame: 1 + Math.floor(p * 3), frameWidth: 80, frameHeight: 64 };
          // Ease the windup recoil (-3px) into the lunge so the first strike frame
          // no longer snaps the body forward by 9px in a single tick.
          const lunge = Math.min(1, p / 0.35);
          rc.shiftX = -3 + 7 * lunge;
          rc.scaleX = 1 + 0.04 * lunge;
          rc.scaleY = 1 - 0.03 * lunge;
          break;
        }
        case 'recover': {
          const p = Math.min(0.999, r.t / Math.max(0.05, this.duel.bramaRecoverTime()));
          rc.anim = { sheet: 'pengawal_elit_thrust', frame: 4 + Math.floor(p * 4), frameWidth: 80, frameHeight: 64 };
          rc.shiftX = 4 * (1 - p);
          break;
        }
        case 'hurt':
          rc.anim = { sheet: 'pengawal_elit_stagger', frame: 0, frameWidth: 80, frameHeight: 64 };
          rc.shiftX = -2;
          rc.flash = 0.65;
          break;
        case 'stagger': {
          const p = Math.min(0.999, r.t / Math.max(0.1, r.staggerDur));
          rc.anim = { sheet: 'pengawal_elit_stagger', frame: Math.min(5, Math.floor(p * 6)), frameWidth: 80, frameHeight: 64 };
          rc.shiftX = -3;
          rc.flash = Math.floor(t * 12) % 2 === 0 ? 0.3 : 0;
          rc.flashColor = '#9ec8ff';
          break;
        }
      }
      return;
    }

    switch (r.state) {
      case 'idle':
        if (r.moving) {
          rc.anim = {
            sheet: isPhase2 ? 'brama_p2_walk' : 'brama_p1_walk',
            frame: Math.floor(t * (isPhase3 ? 13 : isPhase2 ? 11.5 : 8.5)) % 8,
            frameWidth: 80,
            frameHeight: 64
          };
        } else {
          rc.anim = {
            sheet: isPhase3 ? 'brama_p3_idle' : isPhase2 ? 'brama_p2_idle' : 'brama_p1_idle',
            frame: Math.floor(t * (isPhase3 ? 9 : isPhase2 ? 8.5 : 7.2)) % 8,
            frameWidth: 80,
            frameHeight: 64
          };
        }
        break;

      case 'windup': {
        const windupDur = this.duel.bramaWindupTime();
        const p = Math.min(0.999, r.t / Math.max(0.05, windupDur));
        if (attackKind === 'p3_leap') {
          // Leap-Slam Beruntun: crouch -> coil -> airborne (slam impact on strike).
          rc.anim = { sheet: 'brama_p3_slam_chain', frame: Math.floor(p * 3), frameWidth: 80, frameHeight: 64 };
          rc.alert = true;
        } else if (attackKind === 'p3_drag') {
          // Drag-Slash: blade grinds low before the brutal upward rip.
          rc.anim = { sheet: 'brama_p3_drag', frame: Math.min(3, Math.floor(p * 4)), frameWidth: 80, frameHeight: 64 };
          rc.alert = true;
          rc.shiftX = -2 + 3 * p;
        } else if (attackKind === 'p3_desperation') {
          // Desperation roar/coil before the cross-slash chain.
          rc.anim = { sheet: 'brama_p3_desperation', frame: Math.floor(p * 2), frameWidth: 80, frameHeight: 64 };
          rc.alert = true;
          rc.darkAura = true;
        } else if (attackKind === 'p3_frenzy') {
          // Frenzy 4-Hit Silang: first two cuts use the frenzy sheet, the last two
          // the desperation sheet so the final cross flurry reads distinctly.
          if (r.hitIndex >= 2) {
            rc.anim = { sheet: 'brama_p3_desperation', frame: 6, frameWidth: 80, frameHeight: 64 };
          } else {
            const wFrame = r.hitIndex === 0 ? 0 : 3;
            rc.anim = { sheet: 'brama_p3_frenzy', frame: wFrame, frameWidth: 80, frameHeight: 64 };
          }
        } else if (attackKind === 'p2_crescent') {
          rc.anim = { sheet: 'brama_skill_crescent', frame: Math.floor(p * 3), frameWidth: 80, frameHeight: 64 };
        } else if (attackKind === 'p2_eruption') {
          rc.anim = { sheet: 'brama_skill_eruption', frame: Math.floor(p * 3), frameWidth: 80, frameHeight: 64 };
        } else if (attackKind === 'p3_eclipse') {
          rc.anim = { sheet: 'brama_ult_eclipse', frame: Math.floor(p * 4), frameWidth: 80, frameHeight: 64 };
          rc.alert = true;
          rc.darkAura = true;
        } else {
          const isSlam = attackKind === 'p2_slam';
          const sheet =
            attackKind === 'p1_cleave'
              ? 'brama_p1_cleave'
              : attackKind === 'p2_lunge'
                ? 'brama_p2_lunge'
                : isSlam
                  ? 'brama_p2_slam'
                  : attackKind === 'p2_combo2'
                    ? 'brama_p2_combo2'
                    : 'brama_p2_combo1';
          const windupFrames = 3;
          rc.anim = { sheet, frame: Math.min(windupFrames - 1, Math.floor(p * windupFrames)), frameWidth: 80, frameHeight: 64 };
        }
        rc.flash = 0.16 + 0.24 * Math.abs(Math.sin(t * 32));
        rc.flashColor = isPhase2 ? '#d92638' : '#ffd875';
        rc.glint = {
          color: isPhase2 ? '#ff3b4a' : '#ffe08a',
          intensity: 0.45 + 0.55 * p,
          offsetX: attackKind === 'p2_lunge' ? 14 : -10,
          offsetY: attackKind === 'p2_lunge' ? -22 : -46
        };
        break;
      }

      case 'strike': {
        const activeDur =
          attackKind === 'p3_eclipse'
            ? 0.96
            : attackKind === 'p3_desperation'
              ? 0.92
              : attackKind === 'p2_eruption'
                ? 0.26
                : attackKind === 'p2_crescent'
                  ? 0.22
                  : attackKind === 'p3_drag'
                    ? 0.22
                    : r.leap
                      ? 0.18
                      : r.lunge
                        ? 0.16
                        : 0.12;
        const p = Math.min(0.999, r.t / activeDur);
        if (attackKind === 'p3_leap') {
          // Leap-Slam Beruntun: airborne crash (3) -> ground-shatter impact (4).
          rc.anim = { sheet: 'brama_p3_slam_chain', frame: 3 + Math.min(1, Math.floor(p * 2)), frameWidth: 80, frameHeight: 64 };
          rc.shiftX = 5;
          rc.scaleX = 1.05;
          rc.scaleY = 0.96;
        } else if (attackKind === 'p3_drag') {
          // Drag-Slash: two-frame brutal upward rip (frames 4-5).
          rc.anim = { sheet: 'brama_p3_drag', frame: 4 + Math.min(1, Math.floor(p * 2)), frameWidth: 80, frameHeight: 64 };
          rc.shiftX = 4;
        } else if (attackKind === 'p3_desperation') {
          // Desperation: roar -> cross-slash 1 (frame 2) -> cross-slash 2 (frame 4)
          // -> coil/slam (frame 8) -> settle.
          let dFrame: number;
          if (r.t < 0.22) {
            dFrame = 1;
          } else if (r.t < 0.33) {
            dFrame = 2;
          } else if (r.t < 0.46) {
            dFrame = 3;
          } else if (r.t < 0.57) {
            dFrame = 4;
          } else if (r.t < 0.66) {
            dFrame = 5;
          } else if (r.t < 0.78) {
            dFrame = 7;
          } else {
            dFrame = 8;
          }
          rc.anim = { sheet: 'brama_p3_desperation', frame: dFrame, frameWidth: 80, frameHeight: 64 };
          rc.shiftX = 4;
          rc.darkAura = true;
        } else if (attackKind === 'p3_frenzy') {
          if (r.hitIndex >= 2) {
            rc.anim = { sheet: 'brama_p3_desperation', frame: r.hitIndex === 2 ? 2 : 4, frameWidth: 80, frameHeight: 64 };
          } else {
            const base = r.hitIndex === 0 ? 1 : 4;
            rc.anim = { sheet: 'brama_p3_frenzy', frame: base + Math.min(1, Math.floor(p * 2)), frameWidth: 80, frameHeight: 64 };
          }
          rc.shiftX = 4;
        } else if (attackKind === 'p2_crescent') {
          rc.anim = { sheet: 'brama_skill_crescent', frame: 3 + Math.floor(p * 3), frameWidth: 80, frameHeight: 64 };
          rc.shiftX = 4;
        } else if (attackKind === 'p2_eruption') {
          rc.anim = { sheet: 'brama_skill_eruption', frame: 3 + Math.floor(p * 3), frameWidth: 80, frameHeight: 64 };
          rc.shiftX = 2;
        } else if (attackKind === 'p3_eclipse') {
          // Beat-map to DuelSystem: drag-charge -> swing1 (0.14s) -> swing2 (0.38s)
          // -> plant (0.62s) -> earthshatter slam impact (0.72s) -> settle, so the
          // baked smears and the spawned slash/slam VFX land on the same frames.
          let eclipseFrame: number;
          if (r.t < 0.14) {
            eclipseFrame = 4;
          } else if (r.t < 0.38) {
            eclipseFrame = 4 + Math.floor(((r.t - 0.14) / 0.24) * 2);
          } else if (r.t < 0.62) {
            eclipseFrame = 7 + Math.min(1, Math.floor(((r.t - 0.38) / 0.24) * 2));
          } else if (r.t < 0.7) {
            eclipseFrame = 9 + Math.min(1, Math.floor(((r.t - 0.62) / 0.08) * 2));
          } else if (r.t < 0.9) {
            eclipseFrame = 11;
          } else {
            eclipseFrame = 12;
          }
          rc.anim = { sheet: 'brama_ult_eclipse', frame: Math.min(12, eclipseFrame), frameWidth: 80, frameHeight: 64 };
          rc.shiftX = 5;
          rc.darkAura = true;
        } else {
          const isSlam = attackKind === 'p2_slam';
          const sheet =
            attackKind === 'p1_cleave'
              ? 'brama_p1_cleave'
              : attackKind === 'p2_lunge'
                ? 'brama_p2_lunge'
                : isSlam
                  ? 'brama_p2_slam'
                  : attackKind === 'p2_combo2'
                    ? 'brama_p2_combo2'
                    : 'brama_p2_combo1';
          const strikeStart = 3;
          rc.anim = { sheet, frame: strikeStart + Math.floor(p * 2), frameWidth: 80, frameHeight: 64 };
          rc.shiftX = r.lunge ? 5 : 3;
        }
        rc.scaleX = r.lunge || r.leap ? 1.06 : 1.03;
        rc.scaleY = r.lunge || r.leap ? 0.95 : 0.98;
        break;
      }

      case 'recover': {
        const recDur = Math.max(0.05, this.duel.bramaRecoverTime());
        if (attackKind === 'p3_leap') {
          const p = Math.min(0.999, r.t / recDur);
          rc.anim = { sheet: 'brama_p3_slam_chain', frame: 5 + Math.min(2, Math.floor(p * 3)), frameWidth: 80, frameHeight: 64 };
        } else if (attackKind === 'p3_drag') {
          const p = Math.min(0.999, r.t / recDur);
          rc.anim = { sheet: 'brama_p3_drag', frame: 6 + Math.min(1, Math.floor(p * 2)), frameWidth: 80, frameHeight: 64 };
        } else if (attackKind === 'p3_desperation') {
          rc.anim = { sheet: 'brama_p3_desperation', frame: 9, frameWidth: 80, frameHeight: 64 };
        } else if (attackKind === 'p3_frenzy') {
          if (r.hitIndex >= 3) {
            rc.anim = { sheet: 'brama_p3_desperation', frame: 9, frameWidth: 80, frameHeight: 64 };
          } else if (r.hitIndex === 2) {
            rc.anim = { sheet: 'brama_p3_desperation', frame: 5, frameWidth: 80, frameHeight: 64 };
          } else {
            const rFrame = r.hitIndex === 0 ? 3 : 6;
            rc.anim = { sheet: 'brama_p3_frenzy', frame: rFrame, frameWidth: 80, frameHeight: 64 };
          }
        } else if (attackKind === 'p2_crescent') {
          const p = Math.min(0.999, r.t / recDur);
          rc.anim = { sheet: 'brama_skill_crescent', frame: 6 + Math.floor(p * 2), frameWidth: 80, frameHeight: 64 };
        } else if (attackKind === 'p2_eruption') {
          const p = Math.min(0.999, r.t / recDur);
          rc.anim = { sheet: 'brama_skill_eruption', frame: 6 + Math.floor(p * 4), frameWidth: 80, frameHeight: 64 };
        } else if (attackKind === 'p3_eclipse') {
          rc.anim = { sheet: 'brama_ult_eclipse', frame: 13, frameWidth: 80, frameHeight: 64 };
        } else {
          const isSlam = attackKind === 'p2_slam';
          const sheet =
            attackKind === 'p1_cleave'
              ? 'brama_p1_cleave'
              : attackKind === 'p2_lunge'
                ? 'brama_p2_lunge'
                : isSlam
                  ? 'brama_p2_slam'
                  : attackKind === 'p2_combo2'
                    ? 'brama_p2_combo2'
                    : 'brama_p2_combo1';
          const recStart = 5;
          const recCount = isSlam ? 5 : 3;
          const p = Math.min(0.999, r.t / recDur);
          rc.anim = { sheet, frame: recStart + Math.floor(p * recCount), frameWidth: 80, frameHeight: 64 };
        }
        break;
      }

      case 'hurt':
        rc.anim = {
          sheet: isPhase2 ? 'brama_p2_stagger' : 'brama_p1_stagger',
          frame: 0,
          frameWidth: 80,
          frameHeight: 64
        };
        rc.lean = 0;
        rc.flash = 0.65;
        break;

      case 'stagger': {
        const p = Math.min(0.999, r.t / Math.max(0.1, r.staggerDur));
        rc.anim = {
          sheet: isPhase2 ? 'brama_p2_stagger' : 'brama_p1_stagger',
          frame: Math.min(5, Math.floor(p * 6)),
          frameWidth: 80,
          frameHeight: 64
        };
        rc.lean = 0;
        rc.flash = Math.floor(t * 12) % 2 === 0 ? 0.32 : 0;
        rc.flashColor = '#9ec8ff';
        break;
      }
    }

    // --- Surni (watches the duel anxiously in Phase 1-2; lies lifeless in Phase 3)
    if (isPhase3) {
      this.surniActor.anim = {
        sheet: 'surni_dying',
        frame: 5,
        frameWidth: 64,
        frameHeight: 64
      };
    } else {
      this.surniActor.anim = {
        sheet: 'surni_idle_battle',
        frame: Math.floor(t * 7.2) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    }
  }

  private emitContinuousMotionVfx(dt: number): void {
    const a = this.duel.asep;
    const r = this.duel.brama;

    // Keep spotlight centered on duelists during Amarah Pengawal, then fade cleanly
    if (a.state === 'special') {
      this.vfx.spotlightX = (a.x + r.x) * 0.5;
      this.vfx.spotlightAlpha = Math.min(0.55, this.vfx.spotlightAlpha + dt * 2.5);
    } else if (this.phase === 'fight') {
      if (this.vfx.spotlightAlpha > 0) {
        this.vfx.spotlightAlpha = Math.max(0, this.vfx.spotlightAlpha - dt * 1.8);
      }
      if (this.vfx.speedlinesAlpha > 0) {
        this.vfx.speedlinesAlpha = Math.max(0, this.vfx.speedlinesAlpha - dt * 2.0);
      }
    }

    // Afterimages on Asep Dash, Amarah Pengawal, Kilat Golok, Surya Ult, Tekad Membara, and Brama Thrust/Eclipse
    this.afterimageAccum += dt;
    if (this.afterimageAccum >= 0.032) {
      if (a.state === 'dash') {
        this.afterimageAccum = 0;
        this.spawnAfterimage(this.asepActor, a.buffTimer > 0 ? '#ffd875' : '#5e7fd4', 0.52, 0.18);
      } else if (a.state === 'skill1') {
        this.afterimageAccum = 0;
        const tint = a.t > 0.16 ? '#ffd875' : '#52d6ff';
        this.spawnAfterimage(this.asepActor, tint, 0.68, 0.24);
      } else if (a.state === 'followup') {
        this.afterimageAccum = 0;
        const tint = a.t > 0.2 ? '#ff7a66' : '#ffe0a0';
        this.spawnAfterimage(this.asepActor, tint, 0.66, 0.22);
      } else if (a.state === 'ult') {
        this.afterimageAccum = 0;
        const tint = a.t > 0.95 ? '#ffe9a8' : '#dfe9ff';
        this.spawnAfterimage(this.asepActor, tint, 0.65, 0.24);
      } else if (a.state === 'special') {
        this.afterimageAccum = 0;
        this.spawnAfterimage(this.asepActor, a.t > 0.95 ? '#ffd875' : '#5e9cff', 0.58, 0.22);
      } else if (a.buffTimer > 0 && (a.moving || a.state === 'attack')) {
        this.afterimageAccum = 0;
        this.spawnAfterimage(this.asepActor, '#6cb4ff', 0.32, 0.14);
      } else if (
        r.state === 'strike' &&
        (r.lunge || r.leap || r.drag || r.skillKind === 'p3_eclipse' || r.skillKind === 'p3_desperation')
      ) {
        this.afterimageAccum = 0;
        this.spawnAfterimage(this.bramaActor, '#9e1124', 0.58, 0.22);
      }
    }

    // Projectile & hazard canvas VFX sync (rendered via existing PixelRenderer VFX arrays)
    const dy = this.floorYOffset;
    this.skillVfxAccum += dt;
    if (this.skillVfxAccum >= 0.045) {
      this.skillVfxAccum = 0;
      for (const proj of this.duel.projectiles) {
        if (proj.kind === 'asep_wave') {
          if (this.duel.phase === 3) {
            // Phase 3 fractured crimson-blue pressure wave.
            this.spawnArcSlash(proj.x, proj.y + dy, 17, 23, -1.25, 1.25, '#ff7a66', '#8fd4ff', 6, proj.dir, 0.09);
            this.spawnGroundCrack(proj.x, 221 + dy, 14, '#c23b4a', 0.08);
            this.spawnSparks(proj.x - proj.dir * 8, proj.y + dy, '#ffb0a8', 2);
          } else {
            this.spawnArcSlash(proj.x, proj.y + dy, 16, 22, -1.25, 1.25, '#fff3c4', '#ffd875', 6, proj.dir, 0.09);
            this.spawnSparks(proj.x - proj.dir * 8, proj.y + dy, '#ffd875', 2);
          }
        } else if (proj.kind === 'brama_dark_wave') {
          // Gelombang Gelap: a dark-crimson pressure wave screeching low over the marble.
          this.spawnArcSlash(proj.x, proj.y + dy, 18, 16, -0.85, 0.75, '#8c0f22', '#ff7a8c', 6.5, proj.dir, 0.1);
          this.spawnArcSlash(proj.x, proj.y + dy, 12, 11, -0.6, 0.6, '#3a0710', '#c23b4a', 4, proj.dir, 0.09);
          this.spawnGroundCrack(proj.x, 221 + dy, 18, '#6e4cff', 0.08);
          this.spawnSparks(proj.x - proj.dir * 6, proj.y + dy, '#c8a0ff', 3);
        } else {
          // Cungkilan Gelombang Batu Tanah: low marble shard wave crawling on the floor.
          this.spawnArcSlash(proj.x, proj.y + dy, 14, 10, -0.55, 0.6, '#d4c9b8', '#fff3d6', 5.5, proj.dir, 0.09);
          this.spawnGroundCrack(proj.x, 221 + dy, 16, '#c9b79a', 0.09);
          this.spawnDust(proj.x, proj.y + dy, -proj.dir, 1, '#d4c9b8');
          this.spawnSparks(proj.x - proj.dir * 6, proj.y + dy, '#e8dcc8', 2);
        }
      }
      for (const haz of this.duel.hazards) {
        if (haz.kind === 'dark_pillar') {
          if (haz.telegraph > 0) {
            this.spawnRing(haz.x, 220 + dy, 4, haz.radius, '#d4c9b8', 1.6, 0.1);
            this.spawnSparks(haz.x, 218 + dy, '#e8dcc8', 2);
          } else {
            // Marble chunk bursts erupting along the crack line.
            this.spawnSlash(haz.x - 5, 220 + dy, haz.x - 5, 150 + dy, '#b9a98f', 7);
            this.spawnSlash(haz.x, 220 + dy, haz.x, 144 + dy, '#e8dcc8', 5);
            this.spawnSlash(haz.x + 5, 220 + dy, haz.x + 5, 156 + dy, '#fff3d6', 2);
            this.spawnGroundCrack(haz.x, 221 + dy, haz.radius * 1.5, '#d4c9b8', 0.1);
            this.spawnSparks(haz.x, 188 + dy, '#fff3d6', 3);
            this.spawnDust(haz.x, 220 + dy, 0, 2, '#d4c9b8');
          }
        }
      }
    }

    // Charge-Release glint: grind the golok against the marble floor, kicking up sparks.
    if (a.state === 'charge') {
      this.chargeSparkAccum += dt;
      if (this.chargeSparkAccum >= 0.06) {
        this.chargeSparkAccum = 0;
        const d = a.facing >= 0 ? 1 : -1;
        this.spawnSparks(a.x + d * 10, 220 + dy, '#ffe9a8', 2);
        this.spawnDust(a.x + d * 6, 222 + dy, -d, 1, '#efe6c8');
      }
    } else {
      this.chargeSparkAccum = 0;
    }

    // Brama's Dragging Greatsword Charge: the blade grinds the marble, trailing fire & stone.
    if (r.state === 'strike' && r.skillKind === 'p3_eclipse' && r.t < 0.62) {
      this.bossDragAccum += dt;
      if (this.bossDragAccum >= 0.04) {
        this.bossDragAccum = 0;
        const d = r.facing >= 0 ? 1 : -1;
        this.spawnSparks(r.x - d * 14, 220 + dy, '#ffb45a', 3);
        this.spawnSparks(r.x - d * 10, 218 + dy, '#ffe9a8', 1);
        this.spawnDust(r.x - d * 12, 222 + dy, -d, 2, '#d4c9b8');
        this.spawnGroundCrack(r.x - d * 10, 221 + dy, 22, '#c9b79a', 0.5);
      }
    } else if (r.state === 'windup' && r.drag) {
      // Drag-Slash windup: the greatsword grinds the marble, trailing fire & stone.
      this.bossDragAccum += dt;
      if (this.bossDragAccum >= 0.04) {
        this.bossDragAccum = 0;
        const d = r.facing >= 0 ? 1 : -1;
        this.spawnDirectionalSparks(r.x + d * 16, 218 + dy, d, '#ffb060', 3);
        this.spawnSparks(r.x + d * 12, 220 + dy, '#ffe9a8', 1);
        this.spawnDust(r.x + d * 14, 222 + dy, d, 1, '#e2c8bc');
        if (Math.random() < 0.5) {
          this.spawnGroundCrack(r.x + d * 18, 221 + dy, 12, '#ff6a4a', 0.06);
        }
      }
    } else {
      this.bossDragAccum = 0;
    }

    // Grief aura around Asep at 1 HP ("BERTAHAN!") in Phase 3: crimson-grey motes seeping upward.
    if (this.duel.phase === 3 && this.duelMode === 'boss' && a.hp <= 1) {
      this.griefAuraAccum += dt;
      if (this.griefAuraAccum >= 0.085) {
        this.griefAuraAccum = 0;
        const d = a.facing >= 0 ? 1 : -1;
        this.spawnSparks(a.x - d * 8, 212 + dy, '#b23b4e', 1);
        this.spawnSparks(a.x + d * 6, 204 + dy, '#8a858f', 1);
        this.spawnSparks(a.x + (Math.random() * 18 - 9), 198 + dy, '#e06a6a', 1);
        if (Math.random() < 0.35) {
          this.spawnRing(a.x, 210 + dy, 2, 16 + Math.random() * 8, '#7d1f2e', 1.2, 0.4);
        }
      }
    } else {
      this.griefAuraAccum = 0;
    }

    // Ground skid dust when fighters slide from heavy knockback or braking dash
    this.skidDustAccum += dt;
    if (this.skidDustAccum >= 0.045) {
      if (Math.abs(a.kbVx) > 55) {
        this.skidDustAccum = 0;
        this.spawnDust(a.x, 220 + dy, -Math.sign(a.kbVx), 2, '#d4c9b8');
      } else if (Math.abs(r.kbVx) > 55) {
        this.skidDustAccum = 0;
        this.spawnDust(r.x, 220 + dy, -Math.sign(r.kbVx), 2, '#d4c9b8');
      } else if (a.state === 'dash' && a.t > DASH_TIME * 0.65) {
        this.skidDustAccum = 0;
        this.spawnDust(a.x, 220 + dy, -a.dashDir, 2, '#cfd8ff');
      }
    }
  }

  private getCutsceneTimeScale(): number {
    switch (this.phase) {
      case 'approach':
        return 0.75;
      case 'draw_sword':
        return 0.72;
      case 'skirmish_victory_collapse':
        return 0.5;
      case 'unmask_act': {
        const p = this.phaseTimer / UNMASK_ACT_TIME;
        return p >= 0.42 && p <= 0.85 ? 0.45 : 0.62;
      }
      case 'climax':
        if (!this.climaxClashed) {
          return this.phaseTimer >= 0.95 ? 0.45 : 0.72;
        }
        return 0.44;
      case 'defeat_wait':
      case 'ending_d_death_wait':
        return 0.48;
      case 'ending_a_depart':
        return this.phaseTimer >= 4.2 && this.phaseTimer <= 6.3 ? 0.48 : 0.75;
      case 'ending_b_strike':
        return this.phaseTimer >= 0.95 ? 0.42 : 0.75;
      case 'ending_b_collapse':
        return 0.48;
      case 'ending_b_kneel':
        return 0.58;
      case 'ending_b_brama_wake':
        return this.phaseTimer / ENDING_B_BRAMA_WAKE_TIME >= 0.72 ? 0.45 : 0.65;
      case 'ending_b_asep_counter':
        return 0.48;
      case 'ending_b_finisher_prompt':
        return 0.65;
      case 'ending_b_mutual_kill':
        return 1;
      case 'ending_c_arrest':
        return this.phaseTimer >= 4.7 ? 0.5 : 0.75;
      case 'ending_d_qte_slash':
      case 'ending_d_duel_action':
        return 0.7;
      case 'ending_d_duel_finisher_pause':
        return 0.55;
      case 'ending_d_betrayal':
        return this.phaseTimer >= 3.5 ? 0.44 : 0.75;
      case 'ending_d_blackout':
        return 0.78;
      default:
        return 1;
    }
  }

  private updateCamera(dt: number): void {
    const worldWidth = this.duelMode === 'skirmish' ? 960 : 860;
    const midActors =
      this.asepActor && this.bramaActor
        ? (this.asepActor.x + this.bramaActor.x) / 2
        : 455;

    if (this.phase === 'approach' || this.phase === 'draw_sword') {
      const p =
        this.phase === 'approach'
          ? Math.min(1, this.phaseTimer / APPROACH_TIME) * 0.6
          : 0.6 + Math.min(1, this.phaseTimer / DRAW_SWORD_TIME) * 0.4;
      this.camera.focusPoint(midActors, worldWidth, 1.0 + 0.08 * p, dt);
      return;
    }

    if (this.phase === 'skirmish_victory_collapse' && this.bramaActor) {
      const p = Math.min(1, this.phaseTimer / 1.1);
      const focusX = this.asepActor ? (this.asepActor.x + this.bramaActor.x) / 2 : this.bramaActor.x;
      this.camera.focusPoint(focusX, worldWidth, 1.02 + 0.1 * p, dt);
      return;
    }

    if (this.phase === 'unmask_act' && this.bramaActor) {
      const p = Math.min(1, this.phaseTimer / UNMASK_ACT_TIME);
      this.camera.focusPoint((midActors + this.bramaActor.x) * 0.5, worldWidth, 1.04 + 0.08 * p, dt);
      return;
    }

    if (this.phase === 'climax') {
      const p = Math.min(1, this.phaseTimer / CLIMAX_TOTAL_TIME);
      const zoom = !this.climaxClashed
        ? 1.02 + 0.12 * Math.min(1, this.phaseTimer / CLIMAX_CHARGE_TIME)
        : 1.14 - 0.06 * Math.min(1, (this.phaseTimer - CLIMAX_CHARGE_TIME) / (CLIMAX_TOTAL_TIME - CLIMAX_CHARGE_TIME));
      this.camera.focusPoint(midActors, worldWidth, zoom + p * 0.01, dt);
      return;
    }

    if ((this.phase === 'defeat_wait' || this.phase === 'ending_d_death_wait') && this.asepActor) {
      const dur = this.phase === 'defeat_wait' ? DEFEAT_WAIT_TIME : ENDING_D_DEATH_WAIT_TIME;
      const p = Math.min(1, this.phaseTimer / dur);
      this.camera.focusPoint((this.asepActor.x + midActors) * 0.5, worldWidth, 1.02 + 0.1 * p, dt);
      return;
    }

    if (this.phase === 'ending_a_depart') {
      const p = Math.min(1, this.phaseTimer / ENDING_A_DEPART_TIME);
      this.camera.focusPoint(this.departCamFocusX, 860, 1.0 + 0.05 * Math.sin(p * Math.PI * 0.85), dt);
      return;
    }

    if (this.phase === 'ending_c_arrest' && this.asepActor) {
      const p = Math.min(1, this.phaseTimer / ENDING_C_ARREST_TIME);
      // Tight trio shot: pan + dolly zoom from wide hall into the arrest.
      this.camera.focusPoint(470 + 30 * p, 860, 1.15 + 0.45 * this.easeInOutSine(p), dt);
      return;
    }

    if (this.phase === 'ending_c_relief' && this.asepActor && this.surniActor) {
      this.camera.focusPoint((this.arrestFromAsepX + this.arrestFromSurniX) * 0.5, 860, 1.03, dt);
      return;
    }

    if (this.phase === 'ending_c_scuba_dance' && this.asepActor && this.surniActor) {
      let zoom = 1.03 + Math.min(1, this.phaseTimer / 2.4) * 0.04;
      if (this.scubaDanceStartTriggered && !this.scubaDanceCooldownTriggered) {
        const audioProg = this.audio.getScubaDanceProgress();
        const beatTime = audioProg.isPlaying
          ? audioProg.currentTime
          : Math.max(0, this.phaseTimer - 3.15);
        const beatPhase = (beatTime * (130 / 60)) % 1;
        const beatPulse = Math.pow(Math.max(0, Math.cos(beatPhase * Math.PI * 2)), 4) * 0.035;
        zoom = 1.2 + beatPulse;
      } else if (this.scubaDanceCooldownTriggered) {
        zoom = 1.04;
      }
      this.camera.focusPoint((this.asepActor.x + this.surniActor.x) * 0.5, 860, zoom, dt);
      return;
    }

    if (this.phase === 'ending_c_dawn_romance') {
      this.camera.focusPoint(280, 560, 1.02 + Math.min(1, this.phaseTimer / 7) * 0.05, dt);
      return;
    }

    if (this.phase === 'ending_c_cg') {
      this.camera.focusPoint(280, 560, 1.04, dt);
      return;
    }

    if (this.phase === 'ending_b_brama_wake' && this.bramaActor) {
      const p = Math.min(1, this.phaseTimer / ENDING_B_BRAMA_WAKE_TIME);
      this.camera.focusPoint(this.bramaActor.x - 24, 860, 1.05 + 0.08 * p, dt);
      return;
    }

    if (this.phase === 'ending_b_asep_counter' && this.asepActor && this.bramaActor) {
      const p = Math.min(1, this.phaseTimer / ENDING_B_ASEP_COUNTER_TIME);
      this.camera.focusPoint(midActors, 860, 1.1 + 0.05 * p, dt);
      return;
    }

    if (
      (this.phase === 'ending_b_strike' ||
        this.phase === 'ending_b_collapse' ||
        this.phase === 'ending_b_kneel' ||
        this.phase === 'ending_b_surni_dialogue' ||
        this.phase === 'ending_b_mutual_kill') &&
      this.asepActor &&
      this.surniActor
    ) {
      const focusX = (this.asepActor.x + this.surniActor.x) / 2;
      let zoom = 1.08;
      if (this.phase === 'ending_b_strike') {
        zoom = 1.03 + 0.11 * Math.min(1, this.phaseTimer / ENDING_B_STRIKE_TIME);
      } else if (this.phase === 'ending_b_collapse') {
        zoom = 1.08 + 0.06 * Math.min(1, this.phaseTimer / ENDING_B_COLLAPSE_TIME);
      } else if (this.phase === 'ending_b_kneel') {
        zoom = 1.1 + 0.05 * Math.min(1, this.phaseTimer / ENDING_B_KNEEL_TIME);
      } else if (this.phase === 'ending_b_mutual_kill') {
        zoom =
          this.phaseTimer < 8.85
            ? 1.06 + 0.14 * Math.min(1, this.phaseTimer / 3.45)
            : 1.2 - 0.14 * Math.min(1, (this.phaseTimer - 8.85) / (ENDING_B_MUTUAL_KILL_TIME - 8.85));
      }
      this.camera.focusPoint(focusX, 860, zoom, dt);
      return;
    }

    if (this.phase === 'ending_d_breach' && this.asepActor) {
      const focus = Math.min(300, Math.max(160, this.asepActor.x + 60));
      const breachP = Math.max(0, Math.min(1, this.phaseTimer / ENDING_D_BREACH_TIME));
      this.camera.focusPoint(focus, 860, 1.0 + 0.1 * breachP, dt);
      return;
    }

    if (
      (this.phase === 'ending_d_qte' || this.phase === 'ending_d_qte_slash') &&
      this.asepActor
    ) {
      this.camera.follow((this.asepActor.x + 410) / 2, 'right', 860, dt);
      return;
    }

    if (this.phase === 'ending_d_betrayal' && this.asepActor && this.bramaActor) {
      const p = Math.min(1, this.phaseTimer / ENDING_D_BETRAYAL_TIME);
      this.camera.focusPoint(midActors, 860, 1.02 + 0.14 * p, dt);
      return;
    }

    if (this.phase === 'ending_d_blackout' && this.asepActor && this.surniActor) {
      const p = Math.min(1, this.phaseTimer / ENDING_D_BLACKOUT_TIME);
      this.camera.focusPoint((this.asepActor.x + this.surniActor.x) * 0.5, 860, 1.06 + 0.09 * p, dt);
      return;
    }

    const inCutsceneDialogue =
      this.phase === 'intro_dialogue' ||
      this.phase === 'unmask_dialogue' ||
      this.phase === 'skirmish_victory_dialogue' ||
      this.phase === 'final_choice_dialogue' ||
      this.phase === 'defeat_dialogue' ||
      this.phase === 'ending_a_balairung' ||
      this.phase === 'ending_b_clash_dialogue' ||
      this.phase === 'ending_b_phase3_dialogue' ||
      this.phase === 'ending_c_expose_dialogue' ||
      this.phase === 'ending_d_intro_dialogue' ||
      this.phase === 'ending_d_qte_dialogue' ||
      this.phase === 'ending_d_duel_intro';

    if (inCutsceneDialogue) {
      this.camera.focusPoint(midActors, worldWidth, 1.06, dt);
      return;
    }

    const inDuel =
      this.phase === 'fight' ||
      this.phase === 'fight_banner' ||
      this.phase === 'phase2_banner' ||
      this.phase === 'phase3_banner' ||
      this.phase === 'cutin_ult' ||
      this.phase === 'cutin_boss_ult' ||
      this.phase === 'cutin_helm' ||
      this.phase === 'defeat_panel' ||
      this.phase === 'ending_b_finisher_prompt';

    if (inDuel && this.asepActor && this.bramaActor) {
      this.camera.follow(midActors, 'right', worldWidth, dt);
    } else {
      this.camera.follow(455, 'right', 860, dt);
    }
  }

  // ------------------------------------------------------------------ duel FX

  private handleFx(fx: DuelFx): void {
    const dy = this.floorYOffset;
    switch (fx.type) {
      case 'swing': {
        this.audio.playSlash(fx.step);
        if (fx.hit) {
          this.audio.playBladeHit(fx.step >= 3);
        }
        const x = fx.x;
        const d = fx.dir;
        if (this.duel.phase === 3 && fx.step >= 4) {
          // Amarah Duka finisher: wild overhead golok slammed straight into the marble.
          this.audio.playHeavyImpact();
          this.spawnArcSlash(x + d * 16, 194 + dy, 40, 34, -1.62, 0.85, '#ffb45a', '#fff3d6', 9, d, 0.32);
          this.spawnArcSlash(x + d * 22, 196 + dy, 32, 24, -1.35, 0.9, '#ff6a5a', '#ffffff', 5, d, 0.26);
          this.spawnDirectionalSparks(x + d * 26, 196 + dy, d, '#ffc06a', 30);
          this.spawnDust(x + d * 30, 220 + dy, d, 12, '#e2d0b8');
          this.spawnRing(x + d * 26, 210 + dy, 6, 46, '#ffb46a', 3, 0.3);
          this.spawnGroundCrack(x + d * 34, 221 + dy, 54, '#ffb45a', 2.2);
          for (let i = 1; i <= 3; i++) {
            this.spawnGroundCrack(x + d * (34 + i * 18), 221 + dy, 40 - i * 8, '#d4b48a', 1.4);
          }
          this.vfx.impactFlashFrames = Math.max(this.vfx.impactFlashFrames, 1);
          this.vfx.impactFlashColor = '#fff0d6';
          this.hitStopTimer = Math.max(this.hitStopTimer, 0.16);
          this.camera.kick(d * 7, 3);
          this.camera.shake(7.5, 0.34);
        } else if (this.duel.phase === 3) {
          // Phase 3 wild combo: rapid crimson-gold cuts with an upward rip on hit 3.
          if (fx.step === 1) {
            this.spawnArcSlash(x + d * 12, 196 + dy, 32, 14, -0.95, 0.75, '#ffe0a0', '#ffffff', 4.5, d, 0.17);
            this.spawnDust(x - d * 6, 220 + dy, -d, 3, '#d8bca0');
          } else if (fx.step === 2) {
            this.spawnArcSlash(x + d * 12, 195 + dy, 32, 15, 0.85, -0.85, '#ffd28a', '#ffffff', 4.5, d, 0.17);
            this.spawnDust(x + d * 6, 220 + dy, -d, 3, '#d8bca0');
          } else {
            this.spawnArcSlash(x + d * 12, 200 + dy, 28, 26, 1.1, -1.35, '#ffc06a', '#fff3d6', 6, d, 0.22);
            this.spawnDirectionalSparks(x + d * 20, 196 + dy, d, '#ffb45a', 12);
            this.spawnDust(x + d * 6, 220 + dy, -d, 4, '#e2d0b8');
            this.camera.kick(d * 3, -1);
          }
        } else if (fx.step === 1) {
          // Horizontal waist slash crescent
          this.spawnArcSlash(x + d * 12, 196 + dy, 30, 14, -0.95, 0.75, '#fff7d6', '#ffffff', 4, d, 0.19);
          this.spawnDust(x - d * 6, 220 + dy, -d, 3, '#cfc3b0');
        } else if (fx.step === 2) {
          // Upward backhand crescent
          this.spawnArcSlash(x + d * 12, 194 + dy, 30, 22, 0.85, -1.15, '#fff7d6', '#ffffff', 4.5, d, 0.2);
          this.spawnDust(x + d * 6, 220 + dy, -d, 3, '#cfc3b0');
        } else {
          // Combo 3: Heavy overhead cleave
          this.spawnArcSlash(x + d * 16, 194 + dy, 38, 30, -1.6, 0.75, '#ffd875', '#ffffff', 7.5, d, 0.26);
          this.spawnDust(x + d * 24, 220 + dy, d, 7, '#e2d7c5');
          this.spawnGroundCrack(x + d * 28, 221 + dy, 30, '#ffd875', 1.4);
          this.camera.kick(d * 4, 2);
        }
        break;
      }

      case 'riposte': {
        // Blasphemous auto-riposte counter-slash
        const x = fx.x;
        const d = fx.dir;
        this.audio.playSlash();
        this.audio.playHeavyImpact();
        this.spawnArcSlash(x + d * 16, 192 + dy, 42, 26, -1.25, 0.95, '#ffd875', '#ffffff', 8, d, 0.28);
        this.spawnDirectionalSparks(x + d * 22, 194 + dy, d, '#ffe89c', 22);
        this.spawnDust(x + d * 8, 220 + dy, -d, 6, '#e8dcc8');
        this.spawnRing(x + d * 22, 194 + dy, 6, 38, '#fff3c4', 2.5, 0.26);
        this.camera.kick(d * 7, -1);
        this.camera.shake(6, 0.28);
        this.hitStopTimer = Math.max(this.hitStopTimer, 0.12);
        this.pushText(x + d * 18, 152 + dy, 'BALAS!', '#ffe08a', 11);
        if (this.duel.phase === 3) {
          this.pushText(x + d * 18, 138 + dy, '[J] SILANG GANDA!', '#ffc06a', 9);
        }
        break;
      }

      case 'special_dash': {
        this.audio.playPortalStep();
        this.audio.playSlash();
        this.spawnDust(fx.fromX, 220 + dy, -fx.dir, 8, '#cfd8ff');
        this.spawnSlash(fx.fromX, 196 + dy, fx.toX, 194 + dy, '#9ec8ff', 3);
        if (fx.armorBreak) {
          this.audio.playArmorShatter();
          this.spawnRing(fx.toX + fx.dir * 20, 192 + dy, 6, 44, '#ffd875', 3, 0.28);
          this.pushText(fx.toX + fx.dir * 16, 148 + dy, 'ARMOR BREAK!', '#ffd875', 11);
        }
        break;
      }

      case 'special_hit': {
        const { hitNum, x, dir, damage } = fx;
        this.audio.playSlash();
        this.audio.playBladeHit();
        this.audio.playSwordClash();
        const isGold = hitNum % 2 === 0;
        const arcColor = isGold ? '#ffd875' : '#7ec4ff';
        const angles: [number, number][] = [
          [-1.0, 0.8],
          [0.9, -1.2],
          [-1.3, 0.9],
          [1.1, -1.3],
          [-0.4, 0.4]
        ];
        const [a0, a1] = angles[(hitNum - 1) % angles.length];
        this.spawnArcSlash(x - dir * 8, 192 + dy, 36 + hitNum * 2, 20 + (hitNum % 2) * 8, a0, a1, arcColor, '#ffffff', 6.5, dir, 0.22);
        this.spawnDirectionalSparks(x, 192 + dy, dir, arcColor, 14);
        this.pushText(x + (hitNum % 2 === 0 ? 10 : -10), 162 + dy - hitNum * 4, `-${damage}`, arcColor, 10);
        this.pushText(x - dir * 18, 146 + dy, `${hitNum} HIT!`, '#ffffff', 9);
        this.hitStopTimer = 0.038;
        this.camera.kick(dir * 3.5, hitNum % 2 === 0 ? -1.5 : 1.5);
        this.camera.shake(3.5, 0.14);
        break;
      }

      case 'special_finisher': {
        const { x, hitX, dir, damage } = fx;
        this.audio.playSlash();
        this.audio.playSkillBurst();
        this.audio.playBladeHit(true);
        this.audio.playHeavyImpact();
        this.audio.playSwordClash();
        this.spawnArcSlash(hitX - dir * 6, 190 + dy, 52, 34, -1.55, 0.95, '#ffd875', '#ffffff', 11, dir, 0.36);
        this.spawnArcSlash(hitX - dir * 4, 192 + dy, 42, 26, -1.3, 0.8, '#7ec4ff', '#ffffff', 6, dir, 0.3);
        this.spawnDirectionalSparks(hitX, 192 + dy, dir, '#ffd875', 46);
        this.spawnDust(hitX, 220 + dy, dir, 12, '#f0e4d0');
        this.spawnDust(x, 220 + dy, -dir, 6, '#cfd8ff');
        this.spawnRing(hitX, 192 + dy, 8, 60, '#fff3c4', 4, 0.36);
        this.spawnGroundCrack(hitX, 221 + dy, 56, '#ffd875', 2.4);
        this.pushText(hitX, 150 + dy, `-${damage}!!`, '#ffe08a', 13);

        this.vfx.impactFlashFrames = 2;
        this.vfx.impactFlashColor = '#fff7e0';
        this.vfx.flashAlpha = 0.88;
        this.vfx.flashColor = '#fff7d6';
        this.hitStopTimer = 0.2;
        this.camera.pulseZoom(1.14, 0.3);
        this.camera.kick(dir * 10, 3);
        this.camera.shake(9.5, 0.45);
        break;
      }

      case 'tekad_buff_start': {
        this.audio.playQteSuccess();
        this.spawnRing(fx.x, 196 + dy, 6, 42, '#7ec4ff', 2.5, 0.32);
        this.popBanner('TEKAD MEMBARA! (6 DETIK)', 'gold');
        break;
      }

      case 'hit_brama': {
        this.audio.playBladeHit(fx.heavy);
        if (fx.heavy) {
          this.audio.playHeavyImpact();
        } else {
          this.audio.playSwordClash();
        }
        this.spawnDirectionalSparks(fx.x, 196 + dy, fx.dir, '#ffd875', fx.heavy ? 20 : 10);
        this.pushText(fx.x, 168 + dy, `-${fx.damage}`, fx.heavy ? '#ffe08a' : '#ffffff', fx.heavy ? 11 : 9);
        this.hitStopTimer = Math.max(this.hitStopTimer, fx.heavy ? 0.1 : 0.05);
        this.camera.kick(fx.dir * (fx.heavy ? 5 : 2), 0);
        this.camera.shake(fx.heavy ? 5 : 2, 0.18);
        if (fx.heavy) {
          this.vfx.impactFlashFrames = Math.max(this.vfx.impactFlashFrames, 1);
          this.vfx.impactFlashColor = '#fff7e0';
          this.spawnRing(fx.x, 196 + dy, 4, 28, '#ffd875', 2, 0.22);
        }
        this.vfx.flashAlpha = Math.max(this.vfx.flashAlpha, fx.heavy ? 0.28 : 0.1);
        this.vfx.flashColor = '#fff7d6';
        break;
      }

      case 'hit_asep': {
        this.audio.playBladeHit(true);
        this.audio.playHeavyImpact();
        this.spawnDirectionalSparks(fx.x, 196 + dy, fx.dir, '#ff595e', 16);
        this.spawnDust(fx.x, 220 + dy, fx.dir, 5, '#d4c9b8');
        this.pushText(fx.x, 168 + dy, `-${fx.damage}`, '#ff8a7a', 10);
        this.vfx.flashAlpha = 0.48;
        this.vfx.flashColor = '#ff7373';
        this.hitStopTimer = Math.max(this.hitStopTimer, 0.09);
        this.camera.kick(fx.dir * 6, 1);
        this.camera.shake(5.5, 0.26);
        break;
      }

      case 'asep_critical_1hp': {
        this.audio.playHeartbeat();
        this.heartbeatTimer = 0.85;
        this.vfx.criticalPulse = 1;
        this.pushText(fx.x, 152 + dy, 'BERTAHAN!', '#ff6b78', 11);
        break;
      }

      case 'parry': {
        this.audio.playParryDeflect();
        this.spawnSparks(fx.x, 192 + dy, '#ffe9a8', 30);
        this.spawnRing(fx.x, 192 + dy, 5, 44, '#fff7d6', 3, 0.28);
        this.spawnSlash(fx.x - 20, 176 + dy, fx.x + 20, 208 + dy, '#ffffff', 3);
        this.spawnSlash(fx.x + 20, 176 + dy, fx.x - 20, 208 + dy, '#ffe89c', 2);
        this.pushText(fx.x, 160 + dy, 'PARRY!', '#ffe08a', 12);
        this.vfx.impactFlashFrames = 2;
        this.vfx.impactFlashColor = '#ffffff';
        this.vfx.flashAlpha = 0.65;
        this.vfx.flashColor = '#fff7d6';
        this.hitStopTimer = 0.18;
        this.camera.pulseZoom(1.09, 0.24);
        this.camera.shake(6.5, 0.3);
        this.flags.qteSuccessCount += 1;
        break;
      }

      case 'evade':
        this.pushText(fx.x, 168 + dy, 'LUPUT', '#9ec8ff', 9);
        this.spawnRing(fx.x, 198 + dy, 4, 24, '#9ec8ff', 1.5, 0.2);
        break;

      case 'dash':
        this.audio.playDashWhoosh();
        this.spawnDust(fx.x, 220 + dy, -fx.dir, 5, '#cfd8ff');
        this.spawnAfterimage(this.asepActor, '#5e7fd4', 0.55, 0.18);
        break;

      case 'windup':
        this.audio.playTelegraphGlint(this.duel.phase >= 2);
        if (fx.lunge) {
          this.spawnDust(this.duel.brama.x, 220 + dy, -this.duel.brama.facing, 4, '#a61c2c');
        }
        break;

      case 'strike': {
        if (fx.kind === 'elite_thrust') {
          this.audio.playSpearThrust();
        } else {
          this.audio.playBramaCleave(
            fx.kind === 'p2_slam' ||
              fx.kind === 'p3_leap' ||
              fx.kind === 'p3_frenzy' ||
              fx.kind === 'p3_drag' ||
              fx.kind === 'p3_desperation'
          );
        }
        const d = fx.dir;
        const x = fx.x;
        const dy = this.floorYOffset;
        if (fx.kind === 'elite_thrust') {
          this.spawnSlash(x, 194 + dy, x + d * 56, 194 + dy, '#ffd875', 4.5);
          this.spawnSlash(x + d * 6, 194 + dy, x + d * 52, 194 + dy, '#ffffff', 1.8);
          this.spawnDust(x, 220 + dy, -d, 4, '#d4c9b8');
        } else if (fx.kind === 'p1_cleave') {
          // Phase 1: Clean, noble silver-gold long cleave
          this.spawnArcSlash(x + d * 14, 192, 42, 24, -1.3, 0.8, '#e8c47a', '#ffffff', 5.5, d, 0.24);
          this.spawnDust(x + d * 18, 220, d, 4, '#d4c9b8');
        } else if (fx.kind === 'p2_combo1') {
          // Phase 2 Dark Knight: Thick crimson-black horizontal cleave
          this.spawnArcSlash(x + d * 16, 194, 44, 22, -1.1, 0.85, '#c9182b', '#ffd6db', 7.5, d, 0.25);
          this.spawnDirectionalSparks(x + d * 24, 194, d, '#ff4d5a', 10);
        } else if (fx.kind === 'p2_combo2') {
          // Phase 2 Dark Knight: Upward brutal backhand
          this.spawnArcSlash(x + d * 16, 192, 42, 26, 0.9, -1.25, '#b01224', '#ffd6db', 7.5, d, 0.25);
          this.spawnDirectionalSparks(x + d * 24, 190, d, '#ff4d5a', 10);
        } else if (fx.kind === 'p2_slam') {
          // Phase 2 Dark Knight: Heavy overhead slam cracking the marble floor
          this.audio.playHeavyImpact();
          this.spawnArcSlash(x + d * 18, 192, 46, 34, -1.65, 0.85, '#9e0b1c', '#ff9aa2', 9, d, 0.3);
          this.spawnGroundCrack(x + d * 32, 221, 44, '#d92638', 2.0);
          this.spawnDust(x + d * 30, 220, d, 9, '#7a2c36');
          this.spawnDirectionalSparks(x + d * 32, 214, d, '#ff4d5a', 16);
          this.camera.kick(d * 4, 4);
          this.camera.shake(6, 0.28);
        } else if (fx.kind === 'p3_leap') {
          // Phase 3: Airborne leap-slam cracking the Balairung marble
          this.audio.playHeavyImpact();
          this.spawnArcSlash(x + d * 20, 190, 50, 36, -1.65, 0.9, '#8c0818', '#ffb3ba', 10.5, d, 0.34);
          this.spawnGroundCrack(x + d * 36, 221, 52, '#ff2b40', 2.4);
          this.spawnDust(x + d * 34, 220, d, 11, '#7a2c36');
          this.spawnRing(x + d * 34, 212, 8, 52, '#ff3b4a', 3, 0.32);
          this.spawnDirectionalSparks(x + d * 34, 214, d, '#ff4d5a', 20);
          this.camera.kick(d * 6, 5);
          this.camera.shake(7.5, 0.34);
        } else if (fx.kind === 'p3_drag') {
          // Drag-Slash: brutal upward rip tearing a crimson-gold gash upward.
          this.audio.playHeavyImpact();
          this.spawnArcSlash(x + d * 18, 194, 30, 40, 1.35, -1.5, '#ff7a4a', '#fff0d6', 10, d, 0.3);
          this.spawnArcSlash(x + d * 22, 198, 22, 30, 1.1, -1.3, '#c9182b', '#ffd6db', 6, d, 0.24);
          this.spawnDirectionalSparks(x + d * 30, 196, d, '#ffb060', 26);
          this.spawnDirectionalSparks(x + d * 24, 220, -d, '#ff6a4a', 12);
          this.spawnGroundCrack(x + d * 34, 221, 46, '#ff6a4a', 1.8);
          this.spawnDust(x + d * 26, 220, d, 8, '#c98a70');
          this.camera.kick(d * 5, 2);
          this.camera.shake(5.5, 0.26);
        } else if (fx.kind === 'p3_desperation') {
          // Desperation coil/slam scrub (the cross slashes and dark wave have their own events).
          this.spawnDust(x + d * 8, 220 + dy, -d, 4, '#5a1220');
        } else if (fx.kind === 'p3_frenzy') {
          // Phase 3: Wild close-range multi-slash frenzy
          this.spawnArcSlash(x + d * 16, 192, 44, 26, -1.35, 0.95, '#b81024', '#ffd6db', 8, d, 0.24);
          this.spawnDirectionalSparks(x + d * 24, 192, d, '#ff4d5a', 14);
          this.camera.kick(d * 3.5, 0);
        } else if (fx.kind === 'p2_crescent') {
          // The crescent shard wave is spawned by the brama_crescent event; only kick up marble dust here.
          this.spawnDust(x + d * 6, 220 + dy, -d, 4, '#d4c9b8');
        } else if (fx.kind === 'p2_eruption') {
          // Pillar eruption VFX come from the brama_eruption event; just settle dust at the plunge.
          this.spawnDust(x, 220 + dy, 0, 4, '#d4c9b8');
        } else if (fx.kind === 'p3_eclipse') {
          // Drag-charge scrape at the feet; the real slash/slam VFX arrive from the dedicated eclipse events.
          this.spawnDust(x, 220 + dy, -d, 5, '#7a2c36');
          this.spawnDirectionalSparks(x - d * 10, 216 + dy, -d, '#ff4d5a', 6);
        } else {
          // p2_lunge: Crimson Thrust
          this.spawnSlash(x - d * 10, 196, x + d * 64, 194, '#d92638', 6);
          this.spawnSlash(x - d * 4, 196, x + d * 58, 194, '#ffd6db', 2);
          this.spawnDust(x, 220, -d, 7, '#6e1e29');
          this.camera.kick(d * 5, 0);
        }
        break;
      }

      case 'resolve_ready':
        this.audio.playQteSuccess();
        this.popBanner('ULTIMATE SIAP! [U/E]', 'gold');
        break;

      case 'skill1_dash': {
        this.audio.playDashWhoosh();
        this.audio.playSlash(2);
        this.spawnDust(fx.fromX, 220 + dy, -fx.dir, 8, '#9ec8ff');
        this.spawnSlash(fx.fromX, 196 + dy, fx.toX, 194 + dy, '#52d6ff', 4);
        this.spawnSlash(fx.fromX, 198 + dy, fx.toX, 196 + dy, '#ffd875', 2);
        this.camera.kick(fx.dir * 4, 0);
        break;
      }

      case 'skill1_slash': {
        this.audio.playSlash(3);
        if (fx.hit) {
          this.audio.playSwordClash();
          this.vfx.impactFlashFrames = Math.max(this.vfx.impactFlashFrames, 1);
          this.vfx.impactFlashColor = '#fff7e0';
        }
        this.spawnSlash(fx.x - 24, 174 + dy, fx.x + 24, 212 + dy, '#52d6ff', 4);
        this.spawnSlash(fx.x + 22, 176 + dy, fx.x - 22, 210 + dy, '#ffd875', 3);
        this.spawnDirectionalSparks(fx.x, 194 + dy, fx.dir, '#ffd875', fx.hit ? 22 : 10);
        this.spawnRing(fx.x, 194 + dy, 4, 34, '#7ec4ff', 2.5, 0.22);
        this.camera.shake(fx.hit ? 5 : 2.5, 0.2);
        if (this.duel.phase === 3 && fx.hit) {
          this.pushText(fx.x, 146 + dy, '[J] SPIN-SLASH!', '#ffc06a', 9);
        }
        break;
      }

      case 'skill2_wave': {
        this.audio.playSlash(3);
        if (this.duel.phase === 3) {
          // Charged Gelombang in Phase 3: fractured crimson-blue pressure wave.
          this.spawnArcSlash(fx.x, 194 + dy, 36, 28, -1.2, 1.0, '#ff6a5a', '#8fd4ff', 7.5, fx.dir, 0.24);
          this.spawnArcSlash(fx.x - fx.dir * 4, 196 + dy, 28, 20, -1.0, 0.9, '#9fe0ff', '#ffd6c4', 4, fx.dir, 0.2);
          this.spawnGroundCrack(fx.x + fx.dir * 10, 221 + dy, 30, '#c23b4a', 1.2);
          this.spawnDirectionalSparks(fx.x, 194 + dy, fx.dir, '#ffb0a8', 14);
          this.spawnDust(fx.x - fx.dir * 12, 220 + dy, -fx.dir, 6, '#e2c8bc');
        } else {
          this.spawnArcSlash(fx.x, 194 + dy, 34, 26, -1.2, 1.0, '#fff3c4', '#ffd875', 7, fx.dir, 0.22);
          this.spawnDust(fx.x - fx.dir * 12, 220 + dy, -fx.dir, 6, '#efe6c8');
        }
        this.camera.kick(fx.dir * 3, 0);
        break;
      }

      case 'followup_start': {
        // Chain launch: Asep blurs forward through the opening.
        this.audio.playDashWhoosh();
        this.audio.playSlash(2);
        this.spawnDust(fx.fromX, 220 + dy, -fx.dir, 6, '#d8bca0');
        this.spawnSlash(fx.fromX, 196 + dy, fx.toX, 194 + dy, '#ffe0a0', 3.5);
        this.spawnSlash(fx.fromX, 198 + dy, fx.toX, 196 + dy, '#c23b4a', 2);
        this.spawnAfterimage(this.asepActor, '#e06a6a', 0.6, 0.22);
        break;
      }

      case 'followup_hit': {
        // Tebasan Silang Ganda: two chained gold-red cross cuts with bonus impact.
        const { hitNum, x, dir, damage } = fx;
        this.audio.playSlash(3);
        this.audio.playBladeHit(hitNum > 1);
        this.audio.playSwordClash();
        if (hitNum > 1) {
          this.audio.playHeavyImpact();
        }
        const flip = hitNum % 2 === 1 ? 1 : -1;
        this.spawnArcSlash(x - dir * 6, 194 + dy, 40, 28, -1.35 * flip, 1.0 * flip, '#ffe0a0', '#ffffff', 8, dir, 0.26);
        this.spawnArcSlash(x + dir * 4, 190 + dy, 30, 22, 1.1 * flip, -1.2 * flip, '#ff7a66', '#ffe6d8', 5, dir, 0.22);
        this.spawnDirectionalSparks(x, 192 + dy, dir, '#ffc06a', 30);
        this.spawnDirectionalSparks(x, 190 + dy, -dir, '#ff6a5a', 16);
        this.spawnRing(x, 192 + dy, 5, 40, '#ffe0a0', 2.5, 0.24);
        this.pushText(x, 160 + dy - hitNum * 4, `-${damage}`, '#ffc06a', 11);
        this.pushText(x - dir * 16, 144 + dy, hitNum > 1 ? 'SILANG GANDA!' : 'BALAS!', '#ffe0a0', 9);
        this.hitStopTimer = Math.max(this.hitStopTimer, hitNum > 1 ? 0.12 : 0.06);
        this.camera.kick(dir * (hitNum > 1 ? 6 : 3), hitNum > 1 ? 2 : 0);
        this.camera.shake(hitNum > 1 ? 6 : 3, hitNum > 1 ? 0.28 : 0.16);
        if (hitNum > 1) {
          this.spawnGroundCrack(x, 221 + dy, 36, '#c23b4a', 1.4);
          this.vfx.impactFlashFrames = Math.max(this.vfx.impactFlashFrames, 1);
          this.vfx.impactFlashColor = '#ffe6d8';
        }
        break;
      }

      case 'ult_start': {
        this.audio.playDashWhoosh();
        this.audio.playSlash(3);
        const p3 = this.duel.phase === 3 && this.duelMode === 'boss';
        this.spawnDust(fx.fromX, 220 + dy, -fx.dir, 10, p3 ? '#c98a70' : '#ffd875');
        this.spawnSlash(fx.fromX, 194 + dy, fx.toX, 194 + dy, p3 ? '#ffb45a' : '#ffd875', 4);
        if (fx.armorBreak) {
          this.audio.playArmorShatter();
          this.pushText(fx.toX, 148 + dy, 'ARMOR BREAK!', '#ffd875', 11);
        }
        break;
      }

      case 'ult_hit': {
        const { hitNum, x, dir, damage } = fx;
        this.audio.playSlash((hitNum % 3) + 1);
        this.audio.playBladeHit();
        this.audio.playSwordClash();
        const isGold = hitNum % 2 === 1;
        // White-gold wind pressure & steel sparks (physical silat cross-up, not magic).
        const color = isGold ? '#ffe9a8' : '#e8f4ff';
        const ox = ((hitNum * 17) % 32) - 16;
        const oy = 178 + dy + ((hitNum * 11) % 24);
        // Cross-up: the streak slashes through the body from the opposite side each hit.
        this.spawnSlash(x - 32 + ox, oy - 20, x + 32 + ox, oy + 20, color, 4);
        this.spawnSlash(x + 28 - ox, oy - 18, x - 28 - ox, oy + 18, '#ffffff', 2.4);
        this.spawnDirectionalSparks(x, 192 + dy, dir, '#ffe9a8', 18);
        this.spawnDirectionalSparks(x, 192 + dy, -dir, '#ffffff', 8);
        this.spawnSparks(x, 192 + dy, '#dfe9ff', 4);
        this.pushText(x + ox, 158 + dy - hitNum * 3, `-${damage}`, color, 10);
        this.hitStopTimer = 0.032;
        this.camera.kick(dir * 3, hitNum % 2 === 0 ? -1.5 : 1.5);
        this.camera.shake(4, 0.14);
        if (hitNum === 5) {
          this.vfx.sakugaInvertFrames = 2;
        }
        break;
      }

      case 'ult_finisher': {
        const { x, hitX, dir, damage } = fx;
        const p3 = this.duel.phase === 3 && this.duelMode === 'boss';
        this.audio.playMutualKillImpact();
        this.audio.playSkillBurst();
        this.audio.playBladeHit(true);
        this.audio.playArmorShatter();
        // Heavy Slam Finisher: the great blade drags Brama back, splitting the marble.
        this.spawnArcSlash(hitX - dir * 4, 190 + dy, 58, 38, -1.6, 0.95, p3 ? '#ffb45a' : '#ffe9a8', '#ffffff', 12, dir, 0.38);
        this.spawnArcSlash(hitX, 190 + dy, 46, 28, -1.4, 0.85, p3 ? '#ff7a66' : '#dfe9ff', '#ffffff', 7, dir, 0.32);
        this.spawnDirectionalSparks(hitX, 192 + dy, dir, p3 ? '#ffc06a' : '#ffe9a8', 52);
        this.spawnDust(hitX, 220 + dy, dir, 16, '#f0e4d0');
        this.spawnDust(x, 220 + dy, -dir, 6, '#dfe9ff');
        this.spawnRing(hitX, 192 + dy, 8, 72, p3 ? '#ffb46a' : '#fff3c4', 4.5, 0.38);
        // Long drag furrow carved across the marble from the impact point.
        for (let i = 1; i <= 5; i++) {
          const dx = hitX + dir * i * 16;
          this.spawnGroundCrack(dx, 221 + dy, 64 - i * 6, '#e2d7c5', 2.4);
          this.spawnDust(dx, 222 + dy, dir, 2, '#efe6c8');
        }
        this.pushText(hitX, 148 + dy, `-${damage}!!`, '#ffe08a', 14);
        this.vfx.sakugaInvertFrames = p3 ? 4 : 3;
        this.vfx.impactFlashFrames = 2;
        this.vfx.impactFlashColor = p3 ? '#ffd8c4' : '#fff7e0';
        this.vfx.flashAlpha = 0.92;
        this.vfx.flashColor = p3 ? '#8c1f2e' : '#fff7d6';
        if (p3) {
          // Grief-laden cinematic freeze right before the damage shockwave reads.
          for (let i = 1; i <= 4; i++) {
            this.spawnGroundCrack(hitX - dir * i * 18, 221 + dy, 58 - i * 8, '#c23b4a', 2.0);
            this.spawnGroundCrack(hitX + dir * i * 26, 221 + dy, 70 - i * 10, '#8c1f2e', 2.2);
          }
          this.spawnRing(hitX, 210 + dy, 10, 104, '#c23b4a', 3, 0.5);
          this.spawnSparks(hitX, 190 + dy, '#8a858f', 18);
          this.pushText(hitX, 128 + dy, 'AMARAH DUKA', '#e06a6a', 11);
          this.hitStopTimer = 0.32;
          this.camera.pulseZoom(1.2, 0.42);
          this.camera.kick(dir * 12, 4);
          this.camera.shake(12, 0.56);
        } else {
          this.hitStopTimer = 0.24;
          this.camera.pulseZoom(1.16, 0.34);
          this.camera.kick(dir * 11, 3);
          this.camera.shake(10.5, 0.5);
        }
        break;
      }

      case 'ult_clash': {
        // CLASH BENTURAN BAJA: both great blades meet in a heavy, air-shattering lock.
        this.audio.playMutualKillImpact();
        this.audio.playSwordClash();
        this.audio.playBladeHit(true);
        this.spawnArcSlash(fx.x, 192 + dy, 54, 34, -1.5, 0.9, '#fff7d6', '#ffffff', 12, fx.dir, 0.42);
        this.spawnArcSlash(fx.x, 192 + dy, 46, 28, 0.9, -1.3, '#9fe8ff', '#ffffff', 8, -fx.dir, 0.38);
        this.spawnDirectionalSparks(fx.x, 192 + dy, fx.dir, '#ffe9a8', 58);
        this.spawnDirectionalSparks(fx.x, 192 + dy, -fx.dir, '#dfe9ff', 40);
        this.spawnSparks(fx.x, 192 + dy, '#ffffff', 24);
        this.spawnRing(fx.x, 192 + dy, 8, 44, '#fff7d6', 3, 0.34);
        this.spawnRing(fx.x, 192 + dy, 8, 82, '#9fe8ff', 3.5, 0.46);
        this.spawnGroundCrack(fx.x, 221 + dy, 72, '#ffe9a8', 3.0);
        this.spawnDust(fx.x, 220 + dy, 0, 18, '#d4c9b8');
        this.vfx.sakugaInvertFrames = 3;
        this.vfx.impactFlashFrames = 2;
        this.vfx.impactFlashColor = '#ffffff';
        this.vfx.flashAlpha = 0.96;
        this.vfx.flashColor = '#ffffff';
        if (this.duel.phase === 3) {
          // Phase 3 CLASH: a shorter freeze is followed by a brief dramatic slow-mo
          // so the steel lock reads as a cinematic beat rather than a hard pause.
          this.hitStopTimer = Math.max(this.hitStopTimer, 0.16);
          this.clashSlowMoTimer = 0.35;
        } else {
          this.hitStopTimer = Math.max(this.hitStopTimer, 0.36);
        }
        this.camera.pulseZoom(1.22, 0.42);
        this.camera.kick(fx.dir * 6, 0);
        this.camera.shake(11.5, 0.52);
        this.pushText(fx.x, 148 + dy, 'CLASH!!', '#ffffff', 15);
        this.pushText(fx.x, 128 + dy, 'BENTURAN BAJA', '#ffe9a8', 9);
        break;
      }

      case 'brama_desperation_start': {
        // First drop to <= 50% HP: fury roar + crimson-black aura detonation.
        this.audio.playBramaCleave(true);
        this.audio.playSkillBurst();
        this.audio.playMutualKillImpact();
        this.audio.playTelegraphGlint(true);
        this.spawnRing(fx.x, 192 + dy, 10, 70, '#c2132f', 4.5, 0.5);
        this.spawnRing(fx.x, 196 + dy, 8, 108, '#3a0710', 3.5, 0.6);
        this.spawnDirectionalSparks(fx.x, 190 + dy, -1, '#ff3b52', 30);
        this.spawnDirectionalSparks(fx.x, 190 + dy, 1, '#ff3b52', 30);
        this.spawnSparks(fx.x, 180 + dy, '#ff7a8c', 24);
        this.spawnSparks(fx.x, 200 + dy, '#6e0d1c', 18);
        this.spawnDust(fx.x, 220 + dy, 0, 14, '#4a0f18');
        this.vfx.impactFlashFrames = 2;
        this.vfx.impactFlashColor = '#c2132f';
        this.vfx.flashAlpha = 0.9;
        this.vfx.flashColor = '#3a0710';
        this.vfx.speedlinesAlpha = 0.8;
        this.bramaActor.darkAura = true;
        this.clashSlowMoTimer = 0.35;
        this.hitStopTimer = Math.max(this.hitStopTimer, 0.2);
        this.camera.pulseZoom(1.16, 0.5);
        this.camera.shake(9, 0.5);
        this.pushText(fx.x, 140 + dy, 'AMUK KEGELAPAN!', '#ff4d5a', 12);
        this.popBanner('BRAMA MENGAMUK!', 'miss');
        break;
      }

      case 'brama_desperation_slash': {
        // Tebasan Silang Ganda: two fast crimson cross cuts during the desperation chain.
        const d = fx.dir;
        this.audio.playBramaCleave(true);
        this.audio.playSwordClash();
        const flip = fx.hitNum % 2 === 1 ? 1 : -1;
        this.spawnArcSlash(fx.x - d * 4, 192 + dy, 42, 26, -1.35 * flip, 1.0 * flip, '#ff3b52', '#ffd6db', 8, d, 0.24);
        this.spawnArcSlash(fx.x + d * 2, 190 + dy, 34, 22, 1.1 * flip, -1.2 * flip, '#8c0f22', '#ff9aa6', 5, d, 0.2);
        this.spawnDirectionalSparks(fx.x, 192 + dy, d, '#ff4d5a', 22);
        this.spawnDirectionalSparks(fx.x, 190 + dy, -d, '#ff3b52', 10);
        this.camera.kick(d * 4, 1);
        this.camera.shake(4, 0.2);
        this.pushText(fx.x, 152 + dy - fx.hitNum * 4, 'SILANG!', '#ff9aa6', 9);
        break;
      }

      case 'brama_dark_wave': {
        // Gelombang Gelap: a dark-crimson pressure wave screeches forward.
        this.audio.playSkillBurst();
        this.audio.playBramaCleave(true);
        this.spawnArcSlash(fx.x, 206 + dy, 26, 20, -0.8, 0.7, '#3a0710', '#ff7a8c', 8, fx.dir, 0.26);
        this.spawnArcSlash(fx.x, 208 + dy, 18, 14, -0.6, 0.6, '#6e0d1c', '#c8a0ff', 4.5, fx.dir, 0.22);
        this.spawnDirectionalSparks(fx.x, 204 + dy, fx.dir, '#c8a0ff', 16);
        this.spawnGroundCrack(fx.x, 221 + dy, 26, '#6e4cff', 1.5);
        this.spawnDust(fx.x, 222 + dy, -fx.dir, 6, '#5a1220');
        this.camera.kick(fx.dir * 4, 2);
        this.camera.shake(4, 0.22);
        break;
      }

      case 'projectile_parry': {
        this.audio.playParryDeflect();
        this.spawnSparks(fx.x, 192 + dy, '#ffe9a8', 22);
        this.spawnRing(fx.x, 192 + dy, 4, 34, '#fff7d6', 2.5, 0.24);
        this.pushText(fx.x, 158 + dy, 'TANGKIS!', '#ffe08a', 11);
        this.vfx.impactFlashFrames = 1;
        this.vfx.impactFlashColor = '#fff7e0';
        this.hitStopTimer = Math.max(this.hitStopTimer, 0.08);
        break;
      }

      case 'brama_crescent': {
        // Cungkilan Gelombang Batu Tanah: greatsword gouges the marble, hurling a low shard wave.
        this.audio.playBramaCleave();
        this.audio.playHeavyImpact();
        this.spawnArcSlash(fx.x, 216 + dy, 30, 12, -0.5, 0.6, '#d4c9b8', '#fff3d6', 6.5, fx.dir, 0.22);
        this.spawnSlash(fx.x, 218 + dy, fx.x + fx.dir * 42, 216 + dy, '#e8dcc8', 4);
        this.spawnGroundCrack(fx.x + fx.dir * 14, 221 + dy, 34, '#c9b79a', 1.8);
        this.spawnDirectionalSparks(fx.x + fx.dir * 18, 214 + dy, fx.dir, '#e8dcc8', 12);
        this.spawnDust(fx.x, 220 + dy, -fx.dir, 8, '#d4c9b8');
        this.camera.kick(fx.dir * 3, 2);
        this.camera.shake(4, 0.2);
        break;
      }

      case 'brama_eruption': {
        // Tancap Pedang Pecah Marmer: two-handed plunge sends cracks racing out from Brama.
        this.audio.playSkillBurst();
        this.audio.playHeavyImpact();
        this.audio.playHelmetClang();
        this.spawnRing(fx.x, 220 + dy, 6, 50, '#d4c9b8', 3, 0.3);
        this.spawnGroundCrack(fx.x, 221 + dy, 42, '#e8dcc8', 2.2);
        this.spawnDirectionalSparks(fx.x, 216 + dy, 0, '#e8dcc8', 16);
        this.spawnDust(fx.x, 220 + dy, 0, 10, '#d4c9b8');
        this.camera.shake(6.5, 0.3);
        this.camera.kick(0, 3);
        break;
      }

      case 'brama_eclipse_start': {
        // Dragging Greatsword Charge begins after the boss super-freeze.
        this.audio.playSkillBurst();
        this.spawnRing(fx.x, 192 + dy, 8, 58, '#ff3b4a', 3.2, 0.4);
        this.spawnGroundCrack(fx.x, 221 + dy, 44, '#ff2b40', 1.6);
        this.startBossSuperFreeze();
        break;
      }

      case 'brama_eclipse_slash': {
        this.audio.playBramaCleave(true);
        this.audio.playHeavyImpact();
        this.spawnArcSlash(fx.x + fx.dir * 18, 192 + dy, 50, 30, -1.4, 1.0, '#9e0b1c', '#ffd6db', 10, fx.dir, 0.24);
        this.spawnDirectionalSparks(fx.x + fx.dir * 24, 192 + dy, fx.dir, '#ff4d5a', 16);
        this.spawnDust(fx.x + fx.dir * 20, 220 + dy, fx.dir, 6, '#6e1e29');
        this.spawnGroundCrack(fx.x + fx.dir * 22, 221 + dy, 36, '#c9182b', 1.6);
        this.camera.kick(fx.dir * 5, 2);
        this.camera.shake(5.5, 0.18);
        break;
      }

      case 'brama_eclipse_slam': {
        // Earthshatter Slam: the marble splits outward in a wide left-right shockwave.
        this.audio.playSkillBurst();
        this.audio.playMutualKillImpact();
        this.audio.playHeavyStomp();
        this.spawnRing(fx.x, 212 + dy, 10, 82, '#ff2b40', 4.5, 0.38);
        this.spawnRing(fx.x, 218 + dy, 12, 112, '#ff7a5a', 2.5, 0.44);
        this.spawnGroundCrack(fx.x, 221 + dy, 92, '#ff2b40', 3.0);
        for (let i = 1; i <= 4; i++) {
          this.spawnGroundCrack(fx.x - i * 20, 221 + dy, 54 - i * 7, '#d4c9b8', 2.2);
          this.spawnGroundCrack(fx.x + i * 20, 221 + dy, 54 - i * 7, '#d4c9b8', 2.2);
        }
        this.spawnDirectionalSparks(fx.x, 214 + dy, -1, '#e8dcc8', 18);
        this.spawnDirectionalSparks(fx.x, 214 + dy, 1, '#e8dcc8', 18);
        this.spawnDust(fx.x, 220 + dy, 0, 16, '#7a2c36');
        this.spawnDust(fx.x - 24, 220 + dy, -1, 6, '#d4c9b8');
        this.spawnDust(fx.x + 24, 220 + dy, 1, 6, '#d4c9b8');
        this.vfx.sakugaInvertFrames = 2;
        this.vfx.impactFlashFrames = 2;
        this.vfx.impactFlashColor = '#ff7380';
        this.camera.shake(10, 0.44);
        break;
      }
    }
  }

  // ------------------------------------------------------------------ HUD

  private setHudVisible(visible: boolean): void {
    this.els.duel.root.hidden = !visible;
    this.syncQteTouchButtons(visible && this.els.duel.root.dataset.phase === 'qte');
  }

  private syncQteTouchButtons(qteOnly: boolean): void {
    this.qteTouchOnly = qteOnly;
    this.els.duel.ultButton.hidden = qteOnly || !this.duel.resolveReady;
  }

  private invalidateHudCache(): void {
    this.lastAsepHp = -1;
    this.lastBramaHp = -1;
    this.lastResolve = -1;
    this.lastResolveReady = false;
    this.lastPhaseLabel = '';
    this.lastParryAlert = false;
  }

  private updateHud(): void {
    const hud = this.els.duel;
    const a = this.duel.asep;
    const r = this.duel.brama;

    const asepHp = Math.round((a.hp / ASEP_MAX_HP) * 100);
    if (asepHp !== this.lastAsepHp) {
      this.lastAsepHp = asepHp;
      hud.asepHpFill.style.width = `${asepHp}%`;
      hud.asepHpFill.classList.toggle('is-low', asepHp <= 30);
    }

    let bramaHp: number;
    if (this.duelMode === 'skirmish') {
      bramaHp = (r.hp / ELITE_GUARD_MAX_HP) * 100;
    } else if (this.duel.phase === 1) {
      bramaHp =
        ((r.hp - BRAMA_PHASE_BREAK_HP) / (BRAMA_MAX_HP - BRAMA_PHASE_BREAK_HP)) * 100;
    } else if (this.duel.phase === 2) {
      bramaHp =
        ((r.hp - BRAMA_CRITICAL_HP) / (BRAMA_PHASE_BREAK_HP - BRAMA_CRITICAL_HP)) * 100;
    } else {
      bramaHp = (r.hp / BRAMA_P3_MAX_HP) * 100;
    }
    bramaHp = Math.max(0, Math.min(100, Math.round(bramaHp)));
    if (bramaHp !== this.lastBramaHp) {
      this.lastBramaHp = bramaHp;
      hud.bramaHpFill.style.width = `${bramaHp}%`;
    }

    const resolve = Math.round((a.resolve / RESOLVE_MAX) * 100);
    const ready = this.duel.resolveReady;
    if (resolve !== this.lastResolve || ready !== this.lastResolveReady) {
      this.lastResolve = resolve;
      this.lastResolveReady = ready;
      hud.resolveFill.style.width = `${resolve}%`;
      hud.resolveLabel.textContent = ready ? 'ULTIMATE SIAP! [U/E]' : `TEKAD ${resolve}%`;
      hud.resolveLabel.classList.toggle('is-ready', ready);
      hud.resolveFill.classList.toggle('is-ready', ready);
    }
    hud.ultButton.hidden = this.qteTouchOnly || !ready;
    hud.ultButton.classList.toggle('is-ready', ready);

    const buffSec = a.buffTimer > 0 ? Math.ceil(a.buffTimer) : 0;
    const buffLabel = a.buffTimer > 9000 ? '∞' : `${buffSec}s`;
    const baseLabel =
      this.duelMode === 'skirmish'
        ? 'KORIDOR'
        : this.duel.phase === 1
          ? 'FASE 1'
          : this.duel.phase === 2
            ? 'FASE 2'
            : 'FASE 3';
    const label = buffSec > 0 ? `${baseLabel} • TEKAD ${buffLabel}` : baseLabel;
    if (label !== this.lastPhaseLabel) {
      this.lastPhaseLabel = label;
      hud.phaseLabel.textContent = label;
      hud.root.dataset.phase = this.duelMode === 'skirmish' ? 'skirmish' : String(this.duel.phase);
    }

    const parryAlert = r.state === 'windup';
    if (parryAlert !== this.lastParryAlert) {
      this.lastParryAlert = parryAlert;
      hud.parryButton.classList.toggle('is-telegraph-alert', parryAlert);
      hud.parryButton.classList.toggle(
        'is-telegraph-crimson',
        parryAlert && this.duelMode === 'boss' && this.duel.phase >= 2
      );
    }
  }

  private popBanner(text: string, kind: 'big' | 'gold' | 'miss'): void {
    const banner = this.els.duel.banner;
    banner.textContent = text;
    banner.className = '';
    void banner.offsetWidth;
    banner.className = `is-show is-${kind}`;
    this.bannerTimer = kind === 'big' ? 1.2 : 0.9;
  }

  private updateBanner(dt: number): void {
    if (this.bannerTimer <= 0) {
      return;
    }
    this.bannerTimer -= dt;
    if (this.bannerTimer <= 0) {
      this.els.duel.banner.className = '';
    }
  }

  // ------------------------------------------------------------------ cut-in & CG

  private showCutIn(spec: CutInSpec): void {
    const c = this.els.cutin;
    c.portrait.src = this.assets.getCgUrl(spec.cg);
    c.title.textContent = spec.title;
    c.shout.textContent = spec.shout;
    c.overlay.dataset.side = spec.side;
    c.overlay.dataset.theme = spec.theme;
    if (spec.mood) {
      c.overlay.dataset.mood = spec.mood;
    } else {
      c.overlay.removeAttribute('data-mood');
    }
    c.overlay.hidden = false;
    c.overlay.classList.remove('is-active');
    void c.overlay.offsetWidth;
    c.overlay.classList.add('is-active');
    this.callbacks.onCgShown?.(spec.cg);
  }

  private hideCutIn(): void {
    this.els.cutin.overlay.classList.remove('is-active');
    this.els.cutin.overlay.hidden = true;
  }

  private showCg(ending: EndingId): void {
    const cg = this.els.cg;
    const cgKey: CgId =
      ending === 'ending_a'
        ? 'ending_a'
        : ending === 'ending_b'
          ? 'ending_b'
          : ending === 'ending_c'
            ? 'ending_c'
            : 'ending_d_stomp';
    cg.overlay.dataset.cg =
      ending === 'ending_a'
        ? 'a'
        : ending === 'ending_b'
          ? 'b'
          : ending === 'ending_c'
            ? 'c'
            : 'ending_d_stomp';
    cg.imgA.src = this.assets.getCgUrl(cgKey);
    cg.imgB.hidden = true;
    cg.imgB.removeAttribute('src');
    cg.overlay.hidden = false;
    cg.overlay.removeAttribute('data-wipe');
    cg.overlay.removeAttribute('data-flashback');
    cg.overlay.classList.remove(
      'is-active',
      'is-dialogue-backdrop',
      'is-fading-out',
      'is-clash-backdrop',
      'is-clash-silence',
      'is-flashback',
      'is-clash-crosscut'
    );
    void cg.overlay.offsetWidth;
    cg.overlay.classList.add('is-active');
    this.cgShown = true;
    this.cgFadeOutTimer = 0;
    this.phaseTimer = 0;
    this.callbacks.onCgShown?.(cgKey);
  }

  private hideCg(): void {
    const cg = this.els.cg;
    cg.overlay.removeAttribute('data-wipe');
    cg.overlay.removeAttribute('data-flashback');
    cg.overlay.classList.remove(
      'is-active',
      'is-dialogue-backdrop',
      'is-fading-out',
      'is-clash-backdrop',
      'is-clash-silence',
      'is-flashback',
      'is-clash-crosscut'
    );
    cg.imgB.hidden = true;
    cg.imgB.removeAttribute('src');
    cg.overlay.hidden = true;
    this.cgShown = false;
    this.cgFadeOutTimer = 0;
  }

  private showTragedyCg(): void {
    const cg = this.els.cg;
    cg.overlay.dataset.cg = 'surni_terluka';
    cg.imgA.src = this.assets.getCgUrl('surni_terluka');
    cg.imgB.hidden = true;
    cg.imgB.removeAttribute('src');
    cg.overlay.hidden = false;
    cg.overlay.removeAttribute('data-wipe');
    cg.overlay.removeAttribute('data-flashback');
    cg.overlay.classList.remove(
      'is-active',
      'is-dialogue-backdrop',
      'is-fading-out',
      'is-clash-backdrop',
      'is-clash-silence',
      'is-flashback',
      'is-clash-crosscut'
    );
    void cg.overlay.offsetWidth;
    cg.overlay.classList.add('is-active');
    this.cgShown = true;
    this.cgFadeOutTimer = 0;
    this.phaseTimer = 0;
    this.callbacks.onCgShown?.('surni_terluka');
  }

  private skipCg(): void {
    if (this.phase === 'ending_a_cg' && this.cgShown && this.phaseTimer > 0.85) {
      this.finishCg();
    } else if (this.phase === 'ending_b_tragedy_cg' && this.cgShown && this.phaseTimer > 0.85) {
      this.finishTragedyCg();
    } else if (this.phase === 'ending_b_berserk_cg' && this.cgShown && this.phaseTimer > 0.85) {
      this.finishBerserkCg();
    } else if (this.phase === 'ending_d_stomp_cg' && this.cgShown && this.phaseTimer > 0.85) {
      this.advanceFromEndingDStompCg();
    }
  }

  private showActionCg(
    cgId: CgId,
    asBackdrop = false,
    resetPhaseTimer = true
  ): void {
    const cg = this.els.cg;
    cg.overlay.dataset.cg = cgId;
    cg.imgA.src = this.assets.getCgUrl(cgId);
    cg.imgB.hidden = true;
    cg.imgB.removeAttribute('src');
    cg.overlay.hidden = false;
    cg.overlay.removeAttribute('data-wipe');
    cg.overlay.removeAttribute('data-flashback');
    cg.overlay.classList.remove(
      'is-active',
      'is-dialogue-backdrop',
      'is-fading-out',
      'is-clash-backdrop',
      'is-clash-silence',
      'is-flashback',
      'is-clash-crosscut'
    );
    if (asBackdrop) {
      cg.overlay.classList.add('is-clash-backdrop');
    }
    void cg.overlay.offsetWidth;
    cg.overlay.classList.add('is-active');
    this.cgShown = true;
    this.cgFadeOutTimer = 0;
    if (resetPhaseTimer) {
      this.phaseTimer = 0;
    }
    this.callbacks.onCgShown?.(cgId);
  }

  private showFlashbackCg(cgId: CgId, kind: 'memory' | 'tragedy'): void {
    const cg = this.els.cg;
    cg.overlay.dataset.cg = cgId;
    cg.overlay.dataset.flashback = kind;
    cg.overlay.removeAttribute('data-wipe');
    cg.imgA.src = this.assets.getCgUrl(cgId);
    cg.imgB.hidden = true;
    cg.imgB.removeAttribute('src');
    cg.overlay.hidden = false;
    cg.overlay.classList.remove(
      'is-active',
      'is-dialogue-backdrop',
      'is-fading-out',
      'is-clash-silence',
      'is-clash-crosscut'
    );
    cg.overlay.classList.add('is-clash-backdrop', 'is-flashback');
    void cg.overlay.offsetWidth;
    cg.overlay.classList.add('is-active');
    this.cgShown = false;
    this.cgFadeOutTimer = 0;
  }

  private showClashCrossCut(cgId: CgId, dir: 'ltr' | 'rtl', fast: boolean): void {
    const cg = this.els.cg;
    const prevSrc = !cg.imgB.hidden && cg.imgB.getAttribute('src') ? cg.imgB.src : cg.imgA.src;
    if (prevSrc) {
      cg.imgA.src = prevSrc;
    } else {
      cg.imgA.src = this.assets.getCgUrl(cgId);
    }
    cg.overlay.dataset.cg = cgId;
    cg.overlay.dataset.wipe = fast ? `${dir}-fast` : dir;
    cg.overlay.removeAttribute('data-flashback');
    cg.imgB.src = this.assets.getCgUrl(cgId);
    cg.imgB.hidden = false;
    cg.overlay.hidden = false;
    cg.overlay.classList.remove(
      'is-active',
      'is-dialogue-backdrop',
      'is-fading-out',
      'is-clash-silence',
      'is-flashback',
      'is-clash-crosscut'
    );
    cg.overlay.classList.add('is-clash-backdrop', 'is-clash-crosscut');
    void cg.overlay.offsetWidth;
    cg.overlay.classList.add('is-active');
    this.cgShown = false;
    this.cgFadeOutTimer = 0;
    this.callbacks.onCgShown?.(cgId);
  }

  private triggerRgbSplit(durationMs = 260): void {
    const frame = this.els.cg.overlay.closest('#viewport-frame') as HTMLElement | null;
    if (!frame) {
      return;
    }
    frame.classList.remove('fx-rgb-split');
    void frame.offsetWidth;
    frame.classList.add('fx-rgb-split');
    window.setTimeout(() => frame.classList.remove('fx-rgb-split'), durationMs);
  }

  private finishBerserkCg(): void {
    if (this.phase !== 'ending_b_berserk_cg') {
      return;
    }
    this.els.cg.overlay.classList.add('is-fading-out');
    this.cgFadeOutTimer = 0.55;
    this.cgShown = false;
    this.beginPhaseThree();
  }

  private finishTragedyCg(): void {
    if (this.phase !== 'ending_b_tragedy_cg') {
      return;
    }
    this.els.cg.overlay.classList.add('is-fading-out');
    this.cgFadeOutTimer = 0.85;
    this.cgShown = false;
    this.phase = 'ending_b_collapse';
    this.phaseTimer = 0;
  }

  private finishCg(): void {
    if (this.phase === 'ending_a_cg') {
      let choseStorm = false;
      // Let the ending_a CG mist-fade away so the live misty hill scene is revealed underneath
      // for the final dialogue and branching choice.
      this.els.cg.overlay.classList.remove('is-dialogue-backdrop');
      this.els.cg.overlay.classList.add('is-fading-out');
      this.cgFadeOutTimer = 1.1;
      this.cgShown = false;
      this.vfx.customScene = 'ending_a_hill_gaze';
      this.vfx.endingAHillMode = 'gaze';
      this.vfx.endingAHillResponseT = 0;
      this.vfx.endingAPanProgress = 0;
      this.vfx.actorOverrides = [];
      this.phase = 'ending_a_hill_dialogue';
      this.dialogue.start(
        getEndingAHillLines(this.flags, () => {
          choseStorm = true;
        }),
        () => {
          if (choseStorm) {
            this.startEndingAStormBeat();
          } else {
            this.startEndingAAcceptBeat();
          }
        }
      );
      return;
    }
  }

  private startEndingAAcceptBeat(): void {
    // "Terima nasib" — Asep holds his gaze a beat, lowers his head, then resumes the quiet
    // walk away up the misty path before the creator crawl fades in.
    this.phase = 'ending_a_hill_accept';
    this.phaseTimer = 0;
    this.vfx.customScene = 'ending_a_hill_gaze';
    this.vfx.endingAHillMode = 'accept';
    this.vfx.endingAHillResponseT = 0;
    this.vfx.speedlinesAlpha = 0;
    this.vfx.spotlightAlpha = 0;
  }

  private updateEndingAAcceptBeat(dt: number): void {
    this.phaseTimer += dt;
    this.vfx.endingAHillResponseT = this.phaseTimer;
    if (this.phaseTimer >= ENDING_A_HILL_ACCEPT_TIME) {
      this.startEndingACinematicCrawl();
    }
  }

  private startEndingAStormBeat(): void {
    this.phase = 'ending_a_storm_beat';
    this.phaseTimer = 0;
    this.vfx.customScene = 'ending_a_hill_gaze';
    this.vfx.endingAHillMode = 'descend';
    this.vfx.endingAHillResponseT = 0;
    this.vfx.actorOverrides = [];
    this.vfx.spotlightAlpha = 0.5;
    this.vfx.spotlightX = 240;
    this.vfx.speedlinesAlpha = 0.7;
    this.vfx.flashColor = '#0a0410';
    this.vfx.flashAlpha = 0.85;
    this.audio.playCutInDrop();
    this.audio.playBladeHit(true);
    this.audio.playSwordClash();
    this.camera.shake(5.5, 0.45);
    this.showCutIn({
      cg: 'cutin_tekad',
      title: 'TEKAD GELAP',
      shout: 'AKU AKAN MEREBUTNYA KEMBALI!',
      side: 'left',
      theme: 'crimson'
    });
  }

  private updateEndingAStormBeat(dt: number): void {
    this.phaseTimer += dt;
    const t = this.phaseTimer;
    this.vfx.endingAHillResponseT = t;
    if (t < 0.18) {
      this.vfx.flashAlpha = 0.85 * (1 - t / 0.18);
    } else if (this.vfx.flashAlpha > 0) {
      this.vfx.flashAlpha = Math.max(0, this.vfx.flashAlpha - dt * 3.2);
    }
    const fade = Math.max(0, 1 - t / ENDING_A_STORM_BEAT_TIME);
    this.vfx.speedlinesAlpha = 0.7 * fade;
    this.vfx.spotlightAlpha = 0.5 * fade;
    if (t >= ENDING_A_STORM_BEAT_TIME) {
      this.hideCutIn();
      this.vfx.speedlinesAlpha = 0;
      this.vfx.spotlightAlpha = 0;
      this.vfx.flashAlpha = 0;
      this.startEndingD();
    }
  }

  private showEndingAHugPanel(): void {
    const { overlay, img } = this.els.endingAHug;
    img.src = this.assets.getCgUrl('ending_a_hug');
    overlay.hidden = false;
    overlay.classList.remove('is-active', 'is-subtitle-only');
    void overlay.offsetWidth;
    overlay.classList.add('is-active');
    this.camera.shake(2.0, 0.22);
    this.callbacks.onCgShown?.('ending_a_hug');
  }

  private showEndingDSubtitleMode(): void {
    const { overlay } = this.els.endingAHug;
    overlay.hidden = false;
    overlay.classList.remove('is-active');
    void overlay.offsetWidth;
    overlay.classList.add('is-active', 'is-subtitle-only');
  }

  private hideEndingAHugPanel(): void {
    const { overlay, subtitle, speaker, text } = this.els.endingAHug;
    overlay.classList.remove('is-active', 'is-subtitle-only');
    overlay.hidden = true;
    subtitle.classList.remove('is-visible');
    subtitle.hidden = true;
    speaker.textContent = '';
    text.textContent = '';
  }

  private setEndingASubtitle(speakerName: string | null, lineText?: string): void {
    const { subtitle, speaker, text } = this.els.endingAHug;
    if (!speakerName || !lineText) {
      subtitle.classList.remove('is-visible');
      return;
    }
    speaker.textContent = speakerName;
    text.textContent = lineText;
    subtitle.hidden = false;
    subtitle.classList.remove('is-visible');
    void subtitle.offsetWidth;
    subtitle.classList.add('is-visible');
  }

  // ------------------------------------------------------------------ endings

  private openFinalChoiceDialogue(): void {
    this.phase = 'final_choice_dialogue';
    this.endingAFromDefeat = false;
    this.endingBStrikeImpacted = false;
    this.setHudVisible(false);
    this.callbacks.onDuelActiveChange(false);
    this.asepActor.x = FINAL_ASEP_X;
    this.asepActor.pose = 'idle';
    this.asepActor.facing = 'right';
    this.asepActor.lean = 0;
    this.asepActor.yOffset = 0;
    this.bramaActor.x = FINAL_BRAMA_KNEEL_X;
    this.bramaActor.pose = 'unmasked';
    this.bramaActor.facing = 'left';
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.darkAura = false;
    this.bramaActor.anim = { sheet: 'brama_p2_down', frame: 4, frameWidth: 80, frameHeight: 64 };
    this.bramaActor.glint = undefined;
    this.bramaActor.flash = 0;
    this.surniActor.x = SURNI_CLIMAX_X;
    this.surniActor.facing = 'left';
    this.surniActor.yOffset = 0;
    this.surniActor.lean = 0;
    this.surniActor.anim = { sheet: 'surni_idle_battle', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.vfx.speedlinesAlpha = 0.15;

    this.dialogue.start(
      getBattleFinalChoiceLines(this.flags, (ending) => {
        if (ending === 'ending_a') {
          this.startEndingA();
        } else if (ending === 'ending_b') {
          this.startEndingB();
        } else {
          this.startEndingC();
        }
      }),
      () => {
        // Choice callback takes over flow.
      }
    );
  }

  private startEndingA(): void {
    this.callbacks.onEnterEndingMode();
    this.callbacks.onDuelActiveChange(false);
    this.setHudVisible(false);
    this.vfx.speedlinesAlpha = 0;
    this.audio.playBgm('ending_a');
    this.asepActor.lean = 0;
    this.asepActor.yOffset = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    this.asepActor.facing = 'right';

    if (!this.endingAFromDefeat) {
      // Live surrender beat: lower the guard, let the golok slip out of his hand, then bow heavily.
      this.endingADropGolokDropped = false;
      this.vfx.active = true;
      this.vfx.customScene = 'none';
      this.vfx.actorOverrides = [this.surniActor, this.bramaActor, this.asepActor];
      this.asepActor.anim = { sheet: 'asep_drop_golok', frame: 0, frameWidth: 64, frameHeight: 64 };
      this.phase = 'ending_a_drop_golok';
      this.phaseTimer = 0;
      return;
    }

    this.beginEndingABalairungDialogue();
  }

  private updateEndingADropGolok(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / ENDING_A_DROP_GOLOK_TIME);
    const frame = Math.min(7, Math.floor(p * 8));

    this.asepActor.facing = 'right';
    this.asepActor.yOffset = 0;
    this.asepActor.lean = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    this.asepActor.anim = {
      sheet: 'asep_drop_golok',
      frame,
      frameWidth: 64,
      frameHeight: 64
    };

    this.surniActor.anim = {
      sheet: 'surni_idle_battle',
      frame: Math.floor(this.elapsed * 4.5) % 8,
      frameWidth: 64,
      frameHeight: 64
    };
    this.bramaActor.anim = { sheet: 'brama_p2_down', frame: 4, frameWidth: 80, frameHeight: 64 };
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.darkAura = false;
    this.bramaActor.alert = false;
    this.bramaActor.glint = undefined;
    this.bramaActor.flash = 0;

    // The golok leaves his grip around frame 3, synced with the falling prop.
    if (!this.endingADropGolokDropped && frame >= 3) {
      this.endingADropGolokDropped = true;
      if (!this.vfx.props.some((prop) => prop.kind === 'asep_golok')) {
        this.audio.playWeaponDrop();
        this.spawnProp('asep_golok', this.asepActor.x + 12, 206, 18, -60, 7);
      }
    }

    if (p >= 1) {
      this.asepActor.anim = { sheet: 'asep_unarmed_idle', frame: 0, frameWidth: 64, frameHeight: 64 };
      this.beginEndingABalairungDialogue();
    }
  }

  private beginEndingABalairungDialogue(): void {
    this.phase = 'ending_a_balairung';
    this.applyDialogueAliveState();

    this.dialogue.start(getEndingABalairungLines(), () => {
      this.phase = 'ending_a_depart';
      this.phaseTimer = 0;
      this.departZoomTriggered = false;
      this.departPanelShown = false;
      this.departTransitionStarted = false;
      this.departSubtitleStep = 0;
      this.departBramaRiseDustDone = false;
      this.departBramaSwordDropped = false;
      this.departFootstepTimer = 0;

      this.departFromAsepX = this.asepActor.x;
      this.departFromSurniX = this.surniActor.x;
      this.departFromBramaX = this.bramaActor.x;

      this.departAsepStartX = this.endingAFromDefeat
        ? Math.min(FINAL_ASEP_X, Math.max(300, this.asepActor.x))
        : this.asepActor.x;
      this.departAsepPauseX = this.departAsepStartX - 115;
      this.departAsepExitX = Math.max(85, this.departAsepStartX - 255);
      this.departSurniKneelX = Math.max(this.departAsepStartX + 48, 468);
      this.departBramaStartX = this.endingAFromDefeat
        ? Math.max(this.departSurniKneelX + 34, this.bramaActor.x)
        : this.bramaActor.x;
      this.departCamFocusX = 475;

      this.surniActor.hidden = false;
      this.asepActor.alpha = 1;
      this.bramaActor.darkAura = false;
      if (this.endingAFromDefeat) {
        this.flags.bramaUnmasked = true;
        this.bramaActor.pose = 'unmasked';
      }
      this.hideEndingAHugPanel();
    });
  }

  private updateEndingADepart(dt: number): void {
    this.phaseTimer += dt;
    const t = this.phaseTimer;
    const p = Math.min(1, t / ENDING_A_DEPART_TIME);

    // --------------------------------------------------------- Camera framing glide
    // Keeps all 3 actors centered early, shifts left so Asep walks clearly in the left half
    // while the straight split-screen hug illustration occupies the right half, then holds steady.
    if (t < 3.2) {
      this.departCamFocusX = 475;
    } else if (t < 5.6) {
      const camP = this.easeInOutSine((t - 3.2) / 2.4);
      this.departCamFocusX = 475 + (355 - 475) * camP;
    } else if (t < 11.4) {
      const trackP = (t - 5.6) / 5.8;
      this.departCamFocusX = 355 + (318 - 355) * this.easeInOutSine(trackP);
    } else {
      this.departCamFocusX = 318;
    }

    // --------------------------------------------------------- Asep (Live on left side)
    this.asepActor.pose = 'idle';
    this.asepActor.yOffset = 0;
    this.asepActor.lean = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;

    if (t < 0.9) {
      this.asepActor.facing = 'right';
      this.asepActor.x = this.departFromAsepX;
      this.asepActor.alpha = 1;
      if (this.endingAFromDefeat) {
        const riseP = Math.min(1, t / 0.8);
        this.asepActor.anim = {
          sheet: 'asep_down',
          frame: Math.max(0, 4 - Math.floor(riseP * 5)),
          frameWidth: 64,
          frameHeight: 64
        };
      } else {
        this.asepActor.anim = {
          sheet: 'asep_unarmed_idle',
          frame: Math.floor(this.elapsed * 3.8) % 4,
          frameWidth: 64,
          frameHeight: 64
        };
      }
    } else if (t < 4.4) {
      if (!this.departZoomTriggered) {
        this.departZoomTriggered = true;
        this.camera.pulseZoom(1.04, 2.0);
      }
      const walkP = (t - 0.9) / 3.5;
      const walkEase = this.easeInOutSine(walkP);
      this.asepActor.x = this.departFromAsepX + (this.departAsepPauseX - this.departFromAsepX) * walkEase;
      this.asepActor.facing = 'left';
      this.asepActor.alpha = 1;
      this.asepActor.anim = {
        sheet: 'asep_unarmed_walk',
        frame: Math.floor((t - 0.9) * 4.8) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      this.departFootstepTimer += dt;
      if (this.departFootstepTimer >= 0.55) {
        this.departFootstepTimer = 0;
        this.spawnDust(this.asepActor.x + 5, 226, 1, 2, '#cfc3b0');
      }
    } else if (t < 6.1) {
      // Emotional pause mid-step (1.7s): halt -> look back at Surni (~0.85s) -> face forward,
      // upright breath in -> settle, resolved. Frame timing is uneven to favour the backward gaze.
      const pt = t - 4.4;
      const pauseFrame = pt < 0.2 ? 0 : pt < 0.55 ? 1 : pt < 1.05 ? 2 : pt < 1.25 ? 3 : pt < 1.5 ? 4 : 5;
      this.asepActor.x = this.departAsepPauseX;
      this.asepActor.facing = 'left';
      this.asepActor.alpha = 1;
      this.asepActor.anim = {
        sheet: 'asep_unarmed_pause',
        frame: pauseFrame,
        frameWidth: 64,
        frameHeight: 64
      };
    } else if (t < 11.4) {
      const walk2P = (t - 6.1) / 5.3;
      const walk2Ease = this.easeInOutSine(walk2P);
      this.asepActor.x = this.departAsepPauseX + (this.departAsepExitX - this.departAsepPauseX) * walk2Ease;
      this.asepActor.facing = 'left';
      this.asepActor.alpha = t >= 9.7 ? Math.max(0, 1 - (t - 9.7) / 1.6) : 1;
      this.asepActor.anim = {
        sheet: 'asep_unarmed_walk_resolve',
        frame: Math.floor((t - 6.1) * 4.4) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      this.departFootstepTimer += dt;
      if (this.departFootstepTimer >= 0.6 && (this.asepActor.alpha ?? 1) > 0.35) {
        this.departFootstepTimer = 0;
        this.spawnDust(this.asepActor.x + 5, 226, 1, 2, '#cfc3b0');
      }
    } else {
      this.asepActor.x = this.departAsepExitX;
      this.asepActor.facing = 'left';
      this.asepActor.alpha = 0;
    }

    // --------------------------------------------------------- Surni (Runs, reaches out, drops to knees, weeps)
    this.surniActor.yOffset = 0;
    this.surniActor.lean = 0;
    this.surniActor.scaleX = 1;
    this.surniActor.scaleY = 1;
    this.surniActor.facing = 'left';

    if (t < 0.95) {
      this.surniActor.hidden = false;
      this.surniActor.x = this.departFromSurniX;
      this.surniActor.anim = {
        sheet: 'surni_idle_battle',
        frame: Math.floor(this.elapsed * 4.5) % 4,
        frameWidth: 64,
        frameHeight: 64
      };
    } else if (t < 2.05) {
      const runP = (t - 0.95) / 1.1;
      const runEase = this.easeInOutSine(runP);
      this.surniActor.hidden = false;
      this.surniActor.x = this.departFromSurniX + (this.departSurniKneelX - this.departFromSurniX) * runEase;
      this.surniActor.anim = {
        sheet: 'surni_run',
        frame: Math.floor((t - 0.95) * 10.5) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    } else if (t < 2.65) {
      const reachP = (t - 2.05) / 0.6;
      this.surniActor.hidden = false;
      this.surniActor.x = this.departSurniKneelX;
      this.surniActor.anim = {
        sheet: 'surni_stand_cry',
        frame: reachP < 0.6 ? 0 : 1,
        frameWidth: 64,
        frameHeight: 64
      };
    } else if (t < 3.55) {
      const standP = (t - 2.65) / 0.9;
      this.surniActor.hidden = false;
      this.surniActor.x = this.departSurniKneelX;
      this.surniActor.anim = {
        sheet: 'surni_stand_cry',
        frame: 2 + Math.min(2, Math.floor(standP * 3)),
        frameWidth: 64,
        frameHeight: 64
      };
    } else if (t < 4.45) {
      this.surniActor.hidden = false;
      this.surniActor.x = this.departSurniKneelX;
      this.surniActor.anim = {
        sheet: 'surni_stand_cry',
        frame: 5 + (Math.floor((t - 3.35) * 3.0) % 3),
        frameWidth: 64,
        frameHeight: 64
      };
    } else {
      // Zero-pixel handoff into dual-character standing brama_surni_hug sheet
      this.surniActor.hidden = true;
    }

    // --------------------------------------------------------- Brama (Severely injured, UNARMED, limps, kneels & hugs Surni)
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.darkAura = false;
    this.bramaActor.pose = 'unmasked';

    if (this.endingAFromDefeat && !this.departBramaSwordDropped && t >= 0.2) {
      this.departBramaSwordDropped = true;
      if (!this.vfx.props.some((prop) => prop.kind === 'brama_sword')) {
        this.audio.playWeaponDrop();
        this.spawnProp('brama_sword', this.departFromBramaX + 18, 202, 28, -70, 8);
      }
    }

    if (t < 1.15) {
      this.bramaActor.x = this.departFromBramaX;
      this.bramaActor.facing = 'left';
      if (this.endingAFromDefeat) {
        this.bramaActor.anim = {
          sheet: 'brama_unarmed_rise',
          frame: 7,
          frameWidth: 80,
          frameHeight: 64
        };
      } else {
        this.bramaActor.anim = {
          sheet: 'brama_p2_down',
          frame: 4,
          frameWidth: 80,
          frameHeight: 64
        };
      }
    } else if (t < 2.95) {
      this.bramaActor.facing = 'left';
      if (this.endingAFromDefeat) {
        this.bramaActor.x = this.departBramaStartX;
        this.bramaActor.anim = {
          sheet: 'brama_unarmed_rise',
          frame: 6 + (Math.floor(t * 2) % 2),
          frameWidth: 80,
          frameHeight: 64
        };
      } else {
        const riseP = (t - 1.15) / 1.8;
        this.bramaActor.x = this.departFromBramaX;
        this.bramaActor.anim = {
          sheet: 'brama_unarmed_rise',
          frame: Math.min(7, Math.floor(riseP * 8)),
          frameWidth: 80,
          frameHeight: 64
        };
        if (!this.departBramaRiseDustDone && t >= 1.9) {
          this.departBramaRiseDustDone = true;
          this.spawnDust(this.bramaActor.x, 226, 1, 4, '#d4c9b8');
        }
      }
    } else if (t < 4.45) {
      const limpP = (t - 2.95) / 1.5;
      const limpEase = this.easeInOutSine(limpP);
      const fromX = this.endingAFromDefeat ? this.departBramaStartX : this.departFromBramaX;
      const targetX = this.departSurniKneelX + 18;
      this.bramaActor.x = fromX + (targetX - fromX) * limpEase;
      this.bramaActor.facing = 'left';
      this.bramaActor.anim = {
        sheet: 'brama_injured_walk',
        frame: Math.floor((t - 2.95) * 5.0) % 6,
        frameWidth: 80,
        frameHeight: 64
      };
    } else if (t < 5.85) {
      const hugInP = (t - 4.45) / 1.4;
      this.bramaActor.x = this.departSurniKneelX + 7;
      this.bramaActor.facing = 'left';
      this.bramaActor.anim = {
        sheet: 'brama_surni_hug',
        frame: Math.min(5, Math.floor(hugInP * 6)),
        frameWidth: 96,
        frameHeight: 64
      };
    } else {
      this.bramaActor.x = this.departSurniKneelX + 7;
      this.bramaActor.facing = 'left';
      this.bramaActor.anim = {
        sheet: 'brama_surni_hug',
        frame: 6 + (Math.floor((t - 5.85) * 3.2) % 6),
        frameWidth: 96,
        frameHeight: 64
      };
    }

    // --------------------------------------------------------- Split-Screen Insert & Whispered Subtitles
    if (!this.departPanelShown && t >= 5.15) {
      this.departPanelShown = true;
      this.showEndingAHugPanel();
    }

    const subs = getEndingADepartSubtitles(this.flags);
    if (this.departSubtitleStep === 0 && t >= 5.65) {
      this.departSubtitleStep = 1;
      this.setEndingASubtitle('Putri Surni', subs.surniLine);
    } else if (this.departSubtitleStep === 1 && t >= 8.45) {
      this.departSubtitleStep = 2;
      this.setEndingASubtitle(null);
    } else if (this.departSubtitleStep === 2 && t >= 8.8) {
      this.departSubtitleStep = 3;
      this.setEndingASubtitle('Asep', subs.asepLine);
    } else if (this.departSubtitleStep === 3 && t >= 11.55) {
      this.departSubtitleStep = 4;
      this.setEndingASubtitle(null);
    }

    if (p >= 1 && !this.departTransitionStarted) {
      this.departTransitionStarted = true;
      this.transition.start(
        () => {
          this.hideEndingAHugPanel();
          this.surniActor.hidden = false;
          this.asepActor.alpha = undefined;
          this.vfx.customScene = 'ending_a_pan';
          this.vfx.endingAPanProgress = 0;
          this.vfx.actorOverrides = [];
          this.phase = 'ending_a_cg';
          this.phaseTimer = 0;
          this.audio.playAmbient('bukit_lonceng');
          this.audio.playWeddingBell();
          this.showCg('ending_a');
        },
        { fadeOut: 0.95, hold: 0.35, fadeIn: 1.0 }
      );
    }
  }

  private startEndingB(): void {
    this.callbacks.onEnterEndingMode();
    this.callbacks.onDuelActiveChange(false);
    this.setHudVisible(false);
    this.vfx.speedlinesAlpha = 0.65;
    this.phase = 'ending_b_clash_dialogue';

    this.dialogue.start(getEndingBClashLines(), () => {
      this.phase = 'ending_b_strike';
      this.phaseTimer = 0;
      this.endingBFromAsepX = this.asepActor.x;
      this.endingBFromSurniX = this.surniActor.x;
      this.endingBGolokDropped = false;
      this.endingBLandingDustDone = false;
      this.endingBStrikeImpacted = false;
      this.camera.pulseZoom(1.06, 0.8);
    });
  }

  private updateEndingBStrike(dt: number): void {
    this.phaseTimer += dt;
    const t = this.phaseTimer;
    const p = Math.min(1, t / ENDING_B_STRIKE_TIME);

    // Keep defeated Brama resting flat on the marble throughout the strike
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.anim = { sheet: 'brama_p2_down', frame: 4, frameWidth: 80, frameHeight: 64 };

    // 0.00..1.00s: fast sprint; 1.00..1.95s: dramatic slow-motion cleave; 1.95..2.45s: stunned silence hold
    if (t < 1.0) {
      const runP = t / 1.0;
      const asepEase = this.easeInOutSine(runP);
      this.asepActor.x = this.endingBFromAsepX + (442 - this.endingBFromAsepX) * asepEase;
      this.asepActor.facing = 'right';
      this.asepActor.shiftX = 0;
      this.applyCutsceneRun(this.asepActor, dt, 14, 0, '#e2d7c5', 'sprint_swing');
    } else if (t < 1.95) {
      const slowP = (t - 1.0) / 0.95;
      const slowEase = this.easeOutCubic(slowP);
      this.asepActor.x = 442 + (454 - 442) * slowEase;
      this.asepActor.facing = 'right';
      this.asepActor.lean = 0;
      this.asepActor.yOffset = 0;
      this.asepActor.scaleX = 1;
      this.asepActor.scaleY = 1;
      this.asepActor.shiftX = 0;
      this.asepActor.anim = {
        sheet: 'asep_atk3',
        frame: Math.min(4, Math.floor(slowP * 5)),
        frameWidth: 64,
        frameHeight: 64
      };
      this.vfx.speedlinesAlpha = 0.25 * (1 - slowP * 0.6);
      this.afterimageAccum += dt;
      if (slowP < 0.8 && this.afterimageAccum >= 0.09) {
        this.afterimageAccum = 0;
        this.spawnAfterimage(this.asepActor, '#9fb8e8', 0.28, 0.22);
      }
    } else {
      this.vfx.speedlinesAlpha = 0;
      this.asepActor.x = 454;
      this.asepActor.facing = 'right';
      this.asepActor.lean = 0;
      this.asepActor.yOffset = 0;
      this.asepActor.scaleX = 1;
      this.asepActor.scaleY = 1;
      this.asepActor.shiftX = 0;
      this.asepActor.anim = { sheet: 'asep_atk3', frame: 4, frameWidth: 64, frameHeight: 64 };
    }

    // Surni intercepts from t = 0.14s: fast rush up to 1.00s, then slow-mo into the blade until 1.95s
    if (t >= 0.14 && t < 1.95) {
      let surniEase: number;
      let frame: number;
      if (t < 1.0) {
        const fastP = (t - 0.14) / 0.86;
        surniEase = 0.72 * this.easeInOutSine(fastP);
        frame = Math.min(3, Math.floor(fastP * 4));
      } else {
        const slowP = (t - 1.0) / 0.95;
        surniEase = 0.72 + 0.28 * this.easeOutCubic(slowP);
        frame = 3 + Math.min(2, Math.floor(slowP * 3));
      }
      this.surniActor.x = this.endingBFromSurniX + (472 - this.endingBFromSurniX) * surniEase;
      this.surniActor.facing = 'left';
      this.surniActor.yOffset = 0;
      this.surniActor.lean = 0;
      this.surniActor.scaleX = 1;
      this.surniActor.scaleY = 1;
      this.surniActor.shiftX = 0;
      this.surniActor.anim = {
        sheet: 'surni_intercept',
        frame,
        frameWidth: 64,
        frameHeight: 64
      };
    } else if (t >= 1.95) {
      this.surniActor.x = 472;
      this.surniActor.facing = 'left';
      this.surniActor.yOffset = 0;
      this.surniActor.lean = 0;
      this.surniActor.scaleX = 1;
      this.surniActor.scaleY = 1;
      this.surniActor.shiftX = t < 2.13 ? Math.sin((t - 1.95) * 70) * 1.5 : 0;
      this.surniActor.anim = { sheet: 'surni_down', frame: 0, frameWidth: 64, frameHeight: 64 };
    }

    if (t >= 1.95 && !this.endingBStrikeImpacted) {
      this.endingBStrikeImpacted = true;
      // Fatal tragic clash: crisp impact flash, abrupt BGM silence, then 0.50s silent shock hold
      this.audio.stopBgm();
      this.audio.playCutInDrop();
      this.audio.playBramaCleave(true);
      this.audio.playBladeHit(true);
      this.spawnArcSlash(468, 192, 42, 28, -1.25, 0.85, '#ff4d5a', '#ffffff', 8, 1, 0.34);
      this.spawnRing(470, 192, 6, 46, '#ff9aa2', 3, 0.32);
      this.spawnSparks(470, 192, '#ff7373', 28);
      this.vfx.impactFlashFrames = 2;
      this.vfx.impactFlashColor = '#ffffff';
      this.vfx.flashAlpha = 0.85;
      this.vfx.flashColor = '#14080e';
      this.vfx.speedlinesAlpha = 0;
      this.hitStopTimer = 0.22;
      this.camera.shake(6.5, 0.4);
      this.bramaActor.x = 530;
    }

    if (p >= 1) {
      this.surniActor.shiftX = 0;
      this.showTragedyCg();
      this.phase = 'ending_b_tragedy_cg';
      this.phaseTimer = 0;
    }
  }

  private updateEndingBCollapse(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / ENDING_B_COLLAPSE_TIME);
    const fallEase = this.easeOutCubic(Math.min(1, this.phaseTimer / 0.95));

    // Keep defeated Brama resting flat on the marble throughout collapse
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.anim = { sheet: 'brama_p2_down', frame: 4, frameWidth: 80, frameHeight: 64 };

    // Surni collapses tragically onto the marble floor in total silence
    this.surniActor.x = 472 + 10 * fallEase;
    this.surniActor.yOffset = 0;
    this.surniActor.lean = 0;
    this.surniActor.scaleX = 1;
    this.surniActor.scaleY = 1;
    this.surniActor.anim = {
      sheet: 'surni_down',
      frame: Math.min(5, Math.floor(fallEase * 6)),
      frameWidth: 64,
      frameHeight: 64
    };

    if (!this.endingBLandingDustDone && this.phaseTimer >= 0.62) {
      this.endingBLandingDustDone = true;
      this.spawnDust(this.surniActor.x, 228, 1, 5, '#d4c9b8');
      this.spawnDirectionalSparks(this.surniActor.x, 218, 1, '#a81828', 6);
    }

    // Asep holds slash follow-through briefly, then recoils in horrified shock as his golok slips
    this.asepActor.lean = 0;
    this.asepActor.yOffset = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    if (this.phaseTimer < 0.35) {
      this.asepActor.anim = { sheet: 'asep_atk3', frame: 5, frameWidth: 64, frameHeight: 64 };
    } else if (this.phaseTimer < 0.75) {
      const recoilF = this.phaseTimer < 0.55 ? 0 : 1;
      this.asepActor.anim = { sheet: 'asep_hurt', frame: recoilF, frameWidth: 64, frameHeight: 64 };
    } else {
      this.asepActor.anim = { sheet: 'asep_kneel', frame: 0, frameWidth: 64, frameHeight: 64 };
    }

    if (!this.endingBGolokDropped && this.phaseTimer >= 0.55) {
      this.endingBGolokDropped = true;
      this.audio.playWeaponDrop();
      this.spawnProp('asep_golok', this.asepActor.x - 10, 206, -24, -75, -8);
    }

    if (p >= 1) {
      this.phase = 'ending_b_kneel';
      this.phaseTimer = 0;
      this.vfx.spotlightX = this.surniActor.x - 4;
      this.camera.pulseZoom(1.1, 1.4);
    }
  }

  private updateEndingBKneel(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / ENDING_B_KNEEL_TIME);

    // Keep Brama fallen on the floor during Surni's final seconds
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.anim = { sheet: 'brama_p2_down', frame: 4, frameWidth: 80, frameHeight: 64 };

    // Surni weakly lifts trembling hand toward Asep after collapsing
    this.surniActor.yOffset = 0;
    this.surniActor.lean = 0;
    this.surniActor.scaleX = 1;
    this.surniActor.scaleY = 1;
    if (this.phaseTimer < 0.52) {
      this.surniActor.anim = { sheet: 'surni_down', frame: 5, frameWidth: 64, frameHeight: 64 };
    } else {
      const dyingP = Math.min(1, (this.phaseTimer - 0.52) / (ENDING_B_KNEEL_TIME - 0.52));
      this.surniActor.anim = {
        sheet: 'surni_dying',
        frame: Math.min(3, Math.floor(dyingP * 4)),
        frameWidth: 64,
        frameHeight: 64
      };
    }

    // Phase 1 (0..0.52s): Asep steps urgently to Surni's side (unarmed since his sword fell)
    if (this.phaseTimer < 0.52) {
      const runP = this.easeOutCubic(this.phaseTimer / 0.52);
      this.asepActor.x = 454 + (464 - 454) * runP;
      this.asepActor.facing = 'right';
      this.applyCutsceneRun(this.asepActor, dt, 12, 0, '#cfc3b0', 'unarmed');
    } else {
      // Phase 2: Asep drops onto both knees beside Surni in genuine grief
      const kneelP = Math.min(1, (this.phaseTimer - 0.52) / (ENDING_B_KNEEL_TIME - 0.52));
      this.asepActor.x = 464;
      this.asepActor.yOffset = 0;
      this.asepActor.lean = 0;
      this.asepActor.scaleX = 1;
      this.asepActor.scaleY = 1;
      this.asepActor.anim = {
        sheet: 'asep_kneel',
        frame: Math.min(5, Math.floor(kneelP * 6)),
        frameWidth: 64,
        frameHeight: 64
      };
    }

    this.vfx.spotlightX = this.surniActor.x - 4;
    this.vfx.spotlightAlpha = 0.72 * this.easeInOutSine(p);

    if (p >= 1) {
      this.phase = 'ending_b_surni_dialogue';
      this.surniActor.anim = { sheet: 'surni_dying', frame: 2, frameWidth: 64, frameHeight: 64 };
      this.asepActor.anim = { sheet: 'asep_kneel', frame: 4, frameWidth: 64, frameHeight: 64 };
      this.dialogue.start(getEndingBSurniDeathLines(this.flags), () => {
        this.surniActor.anim = { sheet: 'surni_dying', frame: 5, frameWidth: 64, frameHeight: 64 };
        this.vfx.spotlightAlpha = 0;
        this.bramaSwordPickedUp = false;
        this.wakeFromBramaX = this.bramaActor.x;
        this.phase = 'ending_b_brama_wake';
        this.phaseTimer = 0;
      });
    }
  }

  private updateEndingBBramaWake(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / ENDING_B_BRAMA_WAKE_TIME);

    // Surni lies completely motionless now
    this.surniActor.anim = { sheet: 'surni_dying', frame: 5, frameWidth: 64, frameHeight: 64 };

    // Asep stays kneeling in shock, snapping head up only at the final instant
    this.asepActor.yOffset = 0;
    this.asepActor.lean = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    this.asepActor.anim =
      p < 0.78
        ? { sheet: 'asep_kneel', frame: 4, frameWidth: 64, frameHeight: 64 }
        : { sheet: 'asep_pickup_parry', frame: 1, frameWidth: 64, frameHeight: 64 };

    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.facing = 'left';

    if (p < 0.78) {
      const pickP = p / 0.78;
      this.bramaActor.anim = {
        sheet: 'brama_p3_pickup',
        frame: Math.min(7, Math.floor(pickP * 8)),
        frameWidth: 80,
        frameHeight: 64
      };
      if (!this.bramaSwordPickedUp && p >= 0.52) {
        this.bramaSwordPickedUp = true;
        this.vfx.props = this.vfx.props.filter((prop) => prop.kind !== 'brama_sword');
        this.audio.playSwordPickup();
        this.bramaActor.darkAura = true;
        this.spawnSparks(this.bramaActor.x - 10, 212, '#ff4d5a', 14);
        this.spawnDust(this.bramaActor.x, 224, -1, 5, '#7a1b2c');
      }
    } else {
      // Sneaky vicious crimson lunge toward kneeling Asep!
      const lungeP = (p - 0.78) / 0.22;
      const lungeEase = this.easeOutCubic(lungeP);
      const targetX = this.asepActor.x + 36;
      this.bramaActor.x = this.wakeFromBramaX + (targetX - this.wakeFromBramaX) * lungeEase;
      this.bramaActor.darkAura = true;
      this.bramaActor.anim = {
        sheet: 'brama_p2_lunge',
        frame: Math.min(2, Math.floor(lungeP * 3)),
        frameWidth: 80,
        frameHeight: 64
      };
      this.afterimageAccum += dt;
      if (this.afterimageAccum >= 0.03) {
        this.afterimageAccum = 0;
        this.spawnAfterimage(this.bramaActor, '#9e1124', 0.56, 0.2);
      }
    }

    if (p >= 1) {
      this.asepGolokPickedUp = false;
      this.asepCounterParryDone = false;
      this.phase = 'ending_b_asep_counter';
      this.phaseTimer = 0;
      this.camera.pulseZoom(1.12, 0.9);
    }
  }

  private updateEndingBAsepCounter(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / ENDING_B_ASEP_COUNTER_TIME);

    this.surniActor.anim = { sheet: 'surni_dying', frame: 5, frameWidth: 64, frameHeight: 64 };
    this.asepActor.facing = 'right';
    this.asepActor.yOffset = 0;
    this.asepActor.lean = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;

    const asepFrame = Math.min(6, 1 + Math.floor(p * 6));
    this.asepActor.anim = {
      sheet: 'asep_pickup_parry',
      frame: asepFrame,
      frameWidth: 64,
      frameHeight: 64
    };

    if (!this.asepGolokPickedUp && p >= 0.35) {
      this.asepGolokPickedUp = true;
      this.vfx.props = this.vfx.props.filter((prop) => prop.kind !== 'asep_golok');
      this.audio.playSwordPickup();
    }

    if (!this.asepCounterParryDone && p >= 0.62) {
      this.asepCounterParryDone = true;
      this.audio.playParryClang();
      this.audio.playSwordClash();
      this.audio.playBladeHit(true);
      const clashX = (this.asepActor.x + this.bramaActor.x) * 0.5;
      this.spawnSparks(clashX, 192, '#ffe9a8', 34);
      this.spawnRing(clashX, 192, 6, 52, '#fff7d6', 3.5, 0.32);
      this.spawnSlash(clashX - 22, 174, clashX + 22, 210, '#ffffff', 3.5);
      this.vfx.impactFlashFrames = 2;
      this.vfx.impactFlashColor = '#ffffff';
      this.vfx.flashAlpha = 0.85;
      this.vfx.flashColor = '#fff7d6';
      this.camera.shake(7, 0.35);
      this.hitStopTimer = 0.14;
    }

    // Push Brama back after the emergency counter-parry
    if (p >= 0.62) {
      const pushP = this.easeOutCubic((p - 0.62) / 0.38);
      const startRX = this.asepActor.x + 36;
      const endRX = this.asepActor.x + 108;
      this.bramaActor.x = startRX + (endRX - startRX) * pushP;
      this.bramaActor.anim = {
        sheet: 'brama_p2_stagger',
        frame: Math.min(3, Math.floor(pushP * 4)),
        frameWidth: 80,
        frameHeight: 64
      };
    } else {
      this.bramaActor.anim = {
        sheet: 'brama_p2_lunge',
        frame: 3,
        frameWidth: 80,
        frameHeight: 64
      };
    }

    if (p >= 1) {
      this.phase = 'ending_b_phase3_dialogue';
      this.asepActor.anim = { sheet: 'asep_idle_battle', frame: 0, frameWidth: 64, frameHeight: 64 };
      this.bramaActor.anim = { sheet: 'brama_p2_idle', frame: 0, frameWidth: 80, frameHeight: 64 };
      this.dialogue.start(getEndingBPhase3WakeLines(), () => {
        this.phase = 'ending_b_berserk_cg';
        this.audio.playCutInDrop();
        this.camera.shake(7, 0.35);
        this.triggerRgbSplit(280);
        this.showActionCg('brama_berserk');
      });
    }
  }

  private startEndingBFinisherPrompt(): void {
    this.phase = 'ending_b_finisher_prompt';
    this.phaseTimer = 0;
    this.setHudVisible(false);
    this.callbacks.onDuelActiveChange(false);
    this.vfx.criticalPulse = 0.45;
    this.vfx.speedlinesAlpha = 0.6;
    this.vfx.letterboxAlpha = 0.05;
    this.camera.pulseZoom(1.16, 1.85);
    this.audio.stopBgm();
    this.audio.playFinalClashPrompt();

    this.asepActor.x = Math.max(365, Math.min(430, this.duel.asep.x));
    this.asepActor.facing = 'right';
    this.asepActor.anim = { sheet: 'asep_idle_battle', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.bramaActor.x = Math.max(465, Math.min(535, this.duel.brama.x));
    this.bramaActor.facing = 'left';
    this.bramaActor.anim = { sheet: 'brama_p2_stagger', frame: 2, frameWidth: 80, frameHeight: 64 };
    this.surniActor.anim = { sheet: 'surni_dying', frame: 5, frameWidth: 64, frameHeight: 64 };

    // Beat 1 — Tatapan Sunyi: CG clash_split with slow zoom, silence, and interactive "TEBAS TERAKHIR" prompt
    this.showActionCg('clash_split', true, false);
    this.els.cg.overlay.classList.add('is-clash-silence');
    this.els.finalClashPrompt.hidden = false;
    this.els.finalClashButton.focus({ preventScroll: true });
    this.phaseTimer = 0;
  }

  private triggerEndingBMutualKill(): void {
    if (this.phase !== 'ending_b_finisher_prompt') {
      return;
    }
    this.els.finalClashPrompt.hidden = true;
    this.hideCg();
    this.callbacks.onEnterEndingMode();
    this.audio.stopBgm();

    this.mutualKillFromAsepX = this.asepActor.x;
    this.mutualKillFromBramaX = this.bramaActor.x;
    this.mutualKillAsepStartX = Math.max(380, this.surniActor.x - 58);
    this.mutualKillRaphSwordDropped = false;
    this.mutualKillAsepGolokDropped = false;
    this.mutualKillRaphDustDone = false;
    this.mutualKillImpaleTriggered = false;
    this.mutualKillCgShown = false;
    this.mutualKillCgFading = false;
    this.mutualKillSeparated = false;
    this.mutualKillBeatStep = 0;
    this.vfx.letterboxAlpha = 1;
    this.vfx.speedlinesAlpha = 0.85;
    this.camera.pulseZoom(1.18, 1.05);
    this.audio.playSlash(2);
    this.phase = 'ending_b_mutual_kill';
    this.phaseTimer = 0;
  }

  private updateEndingBMutualKill(dt: number): void {
    this.phaseTimer += dt;
    const t = this.phaseTimer;
    const p = Math.min(1, t / ENDING_B_MUTUAL_KILL_TIME);

    this.surniActor.anim = { sheet: 'surni_dying', frame: 5, frameWidth: 64, frameHeight: 64 };
    for (const actor of [this.asepActor, this.bramaActor]) {
      actor.yOffset = 0;
      actor.lean = 0;
      actor.scaleX = 1;
      actor.scaleY = 1;
    }

    const midX = this.surniActor.x + 12;
    const raphFinalX = Math.max(515, Math.min(568, this.surniActor.x + 64));
    const asepFinalX = this.surniActor.x - 44;

    if (t < 3.07) {
      // Beat 2 (0.00..1.15s): Simultaneous sprint + Surni flashback flashes
      // Beat 3 (1.15..3.07s): Accelerating Naruto-style diagonal slash wipe cross-cuts
      const approachP = Math.min(1, t / 1.15);
      const cEase = this.easeOutCubic(approachP);
      const asepFrame = t < 0.72 ? Math.min(2, Math.floor((t / 0.72) * 3)) : 3;
      const raphFrame = t < 0.72 ? Math.min(2, Math.floor((t / 0.72) * 3)) : 3;

      this.vfx.speedlinesAlpha = 0.86;
      this.asepActor.x = this.mutualKillFromAsepX + (midX - 12 - this.mutualKillFromAsepX) * cEase;
      this.asepActor.facing = 'right';
      this.asepActor.shiftX = 0;
      this.asepActor.anim = {
        sheet: 'asep_p3_clash',
        frame: asepFrame,
        frameWidth: 64,
        frameHeight: 64
      };
      this.bramaActor.x = this.mutualKillFromBramaX + (midX + 12 - this.mutualKillFromBramaX) * cEase;
      this.bramaActor.facing = 'left';
      this.bramaActor.darkAura = true;
      this.bramaActor.anim = {
        sheet: 'brama_p2_lunge',
        frame: raphFrame,
        frameWidth: 80,
        frameHeight: 64
      };

      this.afterimageAccum += dt;
      if (this.afterimageAccum >= 0.036) {
        this.afterimageAccum = 0;
        this.spawnAfterimage(this.asepActor, '#5aa0ff', 0.55, 0.2);
        this.spawnAfterimage(this.bramaActor, '#ff3a52', 0.55, 0.2);
      }

      // Beat 2 flashbacks (~0.36s each)
      if (t >= 0.38 && this.mutualKillBeatStep === 0) {
        this.mutualKillBeatStep = 1;
        this.showFlashbackCg('taman_senja', 'memory');
      } else if (t >= 0.76 && this.mutualKillBeatStep === 1) {
        this.mutualKillBeatStep = 2;
        this.showFlashbackCg('surni_terluka', 'tragedy');
      }
      // Beat 3 accelerating diagonal slash wipe cross-cuts
      else if (t >= 1.15 && this.mutualKillBeatStep === 2) {
        this.mutualKillBeatStep = 3;
        this.audio.playSlash(1);
        this.showClashCrossCut('asep_lunge', 'ltr', false);
      } else if (t >= 1.63 && this.mutualKillBeatStep === 3) {
        this.mutualKillBeatStep = 4;
        this.audio.playBramaCleave(true);
        this.showClashCrossCut('brama_lunge', 'rtl', false);
      } else if (t >= 2.07 && this.mutualKillBeatStep === 4) {
        this.mutualKillBeatStep = 5;
        this.audio.playSlash(1);
        this.showClashCrossCut('asep_lunge', 'ltr', true);
      } else if (t >= 2.41 && this.mutualKillBeatStep === 5) {
        this.mutualKillBeatStep = 6;
        this.audio.playBramaCleave(true);
        this.showClashCrossCut('brama_lunge', 'rtl', true);
      } else if (t >= 2.69 && this.mutualKillBeatStep === 6) {
        this.mutualKillBeatStep = 7;
        this.audio.playSlash(3);
        this.showClashCrossCut('asep_lunge', 'ltr', true);
      } else if (t >= 2.89 && this.mutualKillBeatStep === 7) {
        this.mutualKillBeatStep = 8;
        this.audio.playBramaCleave(true);
        this.showClashCrossCut('brama_lunge', 'rtl', true);
      }
    } else if (t < 8.85) {
      this.bramaActor.darkAura = false;
      // Beat 4 (3.07..3.45s): Sudden Naruto-style silence + Sakuga B&W invert + giant X cross-slash
      if (!this.mutualKillImpaleTriggered) {
        this.mutualKillImpaleTriggered = true;
        this.hideCg();
        this.audio.stopBgm();
        this.vfx.sakugaInvertFrames = 7;
        this.vfx.impactFlashFrames = 2;
        this.vfx.impactFlashColor = '#ffffff';
        this.vfx.flashAlpha = 0.88;
        this.vfx.flashColor = '#ffffff';
        this.vfx.speedlinesAlpha = 0;
        this.hitStopTimer = 0.2;
        this.spawnSlash(midX - 62, 148, midX + 62, 226, '#ffffff', 5.0);
        this.spawnSlash(midX + 62, 148, midX - 62, 226, '#ff2b40', 4.5);
        this.spawnSparks(midX, 192, '#ffd875', 36);
        this.spawnRing(midX - 18, 192, 6, 48, '#ff9aa2', 3.2, 0.36);
        this.spawnRing(midX + 18, 192, 6, 48, '#ff9aa2', 3.2, 0.36);
      }
      this.bramaActor.hidden = true;
      this.asepActor.hidden = false;
      this.asepActor.x = midX;
      this.asepActor.facing = 'right';

      let frame: number;
      let trembleOffset = 0;
      if (t < 3.45) {
        // 3.07..3.45s: silent sakuga pierce — take over on the close lunge (f1) and drive
        // straight through to the impale (f2) so the dual sheet never pops back apart.
        const impaleP = (t - 3.07) / 0.38;
        frame = Math.min(2, 1 + Math.floor(impaleP * 2));
      } else if (t < 6.2) {
        // 3.45..6.20s: full-screen anime CG mutual_impale
        frame = 4;
      } else if (t < 8.2) {
        // 6.20..8.20s: Beat 5 — CG fades out while both remain impaled & trembling in silence
        if (t < 7.6) {
          frame = Math.floor((t - 6.2) / 0.22) % 2 === 0 ? 3 : 4;
          const decay = Math.max(0.25, 1 - (t - 6.2) / 1.4);
          trembleOffset = Math.sin(t * 28) * 1.2 * decay;
        } else {
          frame = 5;
          trembleOffset = Math.sin(t * 16) * 0.6;
        }
      } else {
        // 8.20..8.85s: blades slowly slide free (f6 -> f7)
        frame = t < 8.52 ? 6 : 7;
      }

      this.asepActor.shiftX = trembleOffset;
      this.asepActor.anim = { sheet: 'mutual_impale_clash', frame, frameWidth: 112, frameHeight: 64 };

      // 3.45..6.20s: Impact sound + full-screen anime CG mutual_impale
      if (t >= 3.45 && !this.mutualKillCgShown) {
        this.mutualKillCgShown = true;
        this.audio.playMutualKillImpact();
        this.audio.playSkillBurst();
        this.audio.playBladeHit(true);
        this.audio.playBramaCleave(true);
        this.camera.shake(12, 0.6);
        this.triggerRgbSplit(420);
        this.spawnSparks(midX - 18, 192, '#ff4d5a', 28);
        this.spawnSparks(midX + 18, 192, '#ff4d5a', 28);
        this.showActionCg('mutual_impale', false, false);
      }
      if (t >= 6.2 && !this.mutualKillCgFading) {
        this.mutualKillCgFading = true;
        this.els.cg.overlay.classList.add('is-fading-out');
        this.cgFadeOutTimer = 0.95;
        this.cgShown = false;
      }
    } else {
      this.asepActor.shiftX = 0;
      this.vfx.speedlinesAlpha = 0;
      this.bramaActor.darkAura = false;
      this.bramaActor.hidden = false;

      // 8.85s: blades pull free, bodies separate
      if (!this.mutualKillSeparated) {
        this.mutualKillSeparated = true;
        this.audio.playHeavyImpact();
        this.spawnSparks(midX, 196, '#ff4d5a', 22);
        this.spawnDust(midX, 224, 1, 6, '#d4c9b8');
        this.spawnDust(midX, 224, -1, 6, '#d4c9b8');
        this.camera.shake(5, 0.3);
      }

      // 8.85..10.45s: Brama staggers, drops his sword (synced with frame 2 release), and collapses lifeless
      const rDeathP = Math.min(1, (t - 8.85) / 1.6);
      const rSlide = this.easeOutCubic(Math.min(1, (t - 8.85) / 0.45));
      this.bramaActor.x = midX + 12 + (raphFinalX - (midX + 12)) * rSlide;
      this.bramaActor.facing = 'left';
      this.bramaActor.anim =
        t < 9.3
          ? { sheet: 'brama_p2_stagger', frame: 3, frameWidth: 80, frameHeight: 64 }
          : {
              sheet: 'brama_p3_death',
              frame: Math.min(5, Math.floor(((t - 9.3) / 1.15) * 6)),
              frameWidth: 80,
              frameHeight: 64
            };
      if (!this.mutualKillRaphSwordDropped && t >= 9.55) {
        this.mutualKillRaphSwordDropped = true;
        this.audio.playWeaponDrop();
        this.spawnProp('brama_sword', raphFinalX + 12, 200, 48, -110, 10);
      }
      if (!this.mutualKillRaphDustDone && rDeathP >= 0.78) {
        this.mutualKillRaphDustDone = true;
        this.audio.playHeavyImpact();
        this.spawnDust(this.bramaActor.x, 224, 1, 7, '#d4c9b8');
        this.camera.shake(3.5, 0.2);
      }

      // 8.85..12.05s: Asep staggers back, then drops golok and collapses beside Surni without overlapping
      if (t < 9.9) {
        const sP = this.easeOutCubic(Math.min(1, (t - 8.85) / 0.45));
        this.asepActor.x = midX + (this.mutualKillAsepStartX - midX) * sP;
        this.asepActor.facing = 'right';
        this.asepActor.anim = { sheet: 'asep_p3_clash', frame: 5, frameWidth: 64, frameHeight: 64 };
      } else {
        if (!this.mutualKillAsepGolokDropped) {
          this.mutualKillAsepGolokDropped = true;
          this.audio.playWeaponDrop();
          this.spawnProp('asep_golok', this.asepActor.x - 10, 206, -24, -75, -8);
        }
        const aDeathP = Math.min(1, (t - 9.9) / 2.15);
        const moveP = Math.min(1, aDeathP / 0.55);
        this.asepActor.x =
          this.mutualKillAsepStartX + (asepFinalX - this.mutualKillAsepStartX) * this.easeInOutSine(moveP);
        this.asepActor.facing = 'right';
        this.asepActor.anim = {
          sheet: 'asep_p3_death',
          frame: Math.min(7, Math.floor(aDeathP * 8)),
          frameWidth: 64,
          frameHeight: 64
        };
      }
    }

    // 12.00..13.40s: dead silence, crimson vignette fades into cool moonlight on all three bodies
    if (t >= 12.0) {
      const calmP = Math.min(1, (t - 12.0) / 1.4);
      this.vfx.criticalPulse = Math.max(0, (1 - calmP) * 0.4);
      this.vfx.spotlightX = this.surniActor.x - 14;
      this.vfx.spotlightAlpha = 0.68 * calmP;
      this.vfx.letterboxAlpha = Math.max(0, 1 - calmP);
      if (calmP > 0.3) {
        this.vfx.phase3Atmosphere = false;
      }
    }

    if (p >= 1) {
      this.startEndingBCinematicCrawl();
    }
  }

  private startEndingACinematicCrawl(): void {
    this.phase = 'ending_a_cinematic_crawl';
    this.vfx.endingAPanProgress = 0;
    this.vfx.customScene = 'ending_a_pan';
    if (!this.els.cg.overlay.hidden) {
      this.els.cg.overlay.classList.add('is-fading-out');
      this.cgFadeOutTimer = 1.6;
    }
    this.els.endingCrawl.overlay.dataset.ending = 'a';
    this.beginCrawlOverlay(ENDING_A_CREATOR_CRAWL);
    this.audio.playBgm('ending_a');
    this.audio.playWeddingBell();
  }

  private startEndingBCinematicCrawl(): void {
    this.phase = 'ending_b_cinematic_crawl';
    this.vfx.endingBAsepX = this.asepActor.x;
    this.vfx.endingBSurniX = this.surniActor.x;
    this.vfx.endingBBramaX = this.bramaActor.x;
    this.vfx.endingBPanProgress = 0;
    this.vfx.customScene = 'ending_b_pan';
    this.els.endingCrawl.overlay.dataset.ending = 'b';
    this.beginCrawlOverlay(ENDING_B_CREATOR_CRAWL);
    this.audio.playBgm('ending_b_requiem');
    this.callbacks.onCgShown?.('ending_b');
  }

  private startEndingCCinematicCrawl(): void {
    this.phase = 'ending_c_cinematic_crawl';
    this.vfx.endingCPanProgress = 0;
    this.vfx.customScene = 'ending_c_pan';
    this.vfx.actorOverrides = [];
    this.callbacks.onSetStageLocation?.(null);
    if (!this.els.cg.overlay.hidden) {
      this.els.cg.overlay.classList.add('is-fading-out');
      this.cgFadeOutTimer = 1.6;
    }
    this.els.endingCrawl.overlay.dataset.ending = 'c';
    this.beginCrawlOverlay(ENDING_C_CREATOR_CRAWL);
    this.audio.playBgm('ending_c');
  }

  private startEndingC(): void {
    this.callbacks.onEnterEndingMode();
    this.callbacks.onDuelActiveChange(false);
    this.setHudVisible(false);
    this.vfx.active = true;
    this.vfx.customScene = 'none';
    this.vfx.speedlinesAlpha = 0;
    // Babak 1 dimulai dengan tensi pelan, BGM ceria ending_c baru mekar di fajar.
    this.audio.playBgm('koridor_istana', { fadeInMs: 900, volumeScale: 0.55 });
    this.audio.playPaperUnroll();
    this.asepActor.lean = 0;
    this.asepActor.yOffset = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    this.asepActor.facing = 'right';
    this.asepActor.anim = { sheet: 'asep_unarmed_idle', frame: 0, frameWidth: 64, frameHeight: 64 };

    this.guardLeftActor = {
      id: 'ending_c_guard_left',
      visual: 'penjaga',
      pose: 'idle',
      anim: { sheet: 'penjaga_idle', frame: 0, frameWidth: 64, frameHeight: 64 },
      x: 278,
      yOffset: 0,
      facing: 'right'
    };
    this.guardRightActor = {
      id: 'ending_c_guard_right',
      visual: 'pengawal_elit',
      pose: 'idle',
      anim: { sheet: 'pengawal_elit_idle', frame: 0, frameWidth: 80, frameHeight: 64 },
      x: 325,
      yOffset: 0,
      facing: 'right'
    };

    this.vfx.actorOverrides = [
      this.guardLeftActor,
      this.guardRightActor,
      this.surniActor,
      this.bramaActor,
      this.asepActor
    ];

    this.phase = 'ending_c_expose_dialogue';
    this.applyDialogueAliveState();

    this.dialogue.start(getEndingCExposeLines(), () => this.beginEndingCArrest());
  }

  private beginEndingCArrest(): void {
    this.phase = 'ending_c_arrest';
    this.phaseTimer = 0;
    this.arrestShackled = false;
    this.arrestCgStarted = false;
    this.arrestRiseDustDone = false;
    this.arrestThrustDone = false;
    this.arrestFromAsepX = this.asepActor.x;
    this.arrestFromSurniX = this.surniActor.x;
    this.arrestFromBramaX = this.bramaActor.x;
    // Asep & Surni sit behind the guards/Brama so the marching trio reads in front
    // of them and the doomed pair feel like they recede into the background.
    this.vfx.actorOverrides = [
      this.asepActor,
      this.surniActor,
      this.guardLeftActor,
      this.bramaActor,
      this.guardRightActor
    ];
    // False indictment scroll lying in the foreground (matches the arrest CG).
    if (!this.vfx.props.some((prop) => prop.kind === 'decree_letter')) {
      this.spawnProp('decree_letter', this.arrestFromBramaX + 12, BALAIRUNG_FLOOR_Y + 16, 0, 0, 0);
    }
    this.surniActor.hidden = false;
    this.guardLeftActor.hidden = false;
    this.guardRightActor.hidden = false;
    this.guardLeftActor.alpha = 1;
    this.guardRightActor.alpha = 1;
    this.guardLeftActor.lean = 0;
    this.guardRightActor.lean = 0;
    this.asepActor.alpha = 1;
    this.bramaActor.hidden = false;
    this.bramaActor.alpha = 1;
    this.bramaActor.kneeling = false;
    this.bramaActor.darkAura = false;
    this.bramaActor.pose = 'unmasked';
    this.audio.playArmorMarch();
  }

  private getBramaStruggleSheet(): BattleSheetId {
    return this.assets.getBattleSheet('brama_arrest_struggle')
      ? 'brama_arrest_struggle'
      : 'brama_unarmed_rise';
  }

  private updateEndingCArrest(dt: number): void {
    this.phaseTimer += dt;
    const t = this.phaseTimer;

    // Tight trio shot on Brama: Asep & Surni recoil to the edges of the hall (0..0.8s),
    // guards march in (0.8..1.6s) and lock his shoulders (1.6..2.2s), the iron shackles
    // snap (2.2s -> total silence), he is forced down (2.55..3.2s), the elite guard winds
    // up the spear (3.0..3.7s) and thrusts it into his chest (3.7..4.3s), then the bowed
    // hold until the arrest CG cuts in at 5.6s.
    const struggleSheet = this.getBramaStruggleSheet();
    const bramaX = this.arrestFromBramaX;

    let struggleFrame: number;
    if (t < ARREST_MARCH_END) {
      struggleFrame = Math.min(2, Math.floor(Math.max(0, t - 0.3) * 2.2));
    } else if (t < ARREST_SHACKLE_T) {
      struggleFrame = 3;
    } else if (t < ARREST_CROUCH_T) {
      struggleFrame = 4;
    } else if (t < ARREST_SHOVE_END) {
      struggleFrame = 5;
    } else if (t < ARREST_CROUCH_END) {
      struggleFrame = 6;
    } else {
      struggleFrame = 7;
    }

    // --- Brama: rising resistance before the cuffs, then the forced bow.
    this.bramaActor.hidden = false;
    this.bramaActor.alpha = 1;
    this.bramaActor.scaleX = 1;
    this.bramaActor.scaleY = 1;
    this.bramaActor.darkAura = false;
    this.bramaActor.pose = 'unmasked';
    this.bramaActor.facing = 'left';
    const crouched = t >= ARREST_CROUCH_T;
    this.bramaActor.kneeling = crouched;
    this.bramaActor.yOffset = crouched ? 7 : 0;

    if (t < ARREST_MARCH_END) {
      this.bramaActor.x = bramaX;
      this.bramaActor.lean = Math.sin(t * 16) * 0.04;
      this.bramaActor.anim = {
        sheet: struggleSheet,
        frame: struggleFrame,
        frameWidth: 80,
        frameHeight: 64
      };
      if (!this.arrestRiseDustDone && t >= 0.9) {
        this.arrestRiseDustDone = true;
        this.spawnDust(bramaX, 226, 1, 4, '#d4c9b8');
      }
    } else if (t < ARREST_SHACKLE_T) {
      this.bramaActor.x = bramaX + Math.sin((t - ARREST_MARCH_END) * 9) * 5;
      this.bramaActor.lean = Math.sin((t - ARREST_MARCH_END) * 12) * 0.09;
      this.bramaActor.anim = {
        sheet: struggleSheet,
        frame: struggleFrame,
        frameWidth: 80,
        frameHeight: 64
      };
    } else {
      this.bramaActor.x = bramaX;
      this.bramaActor.lean = t < ARREST_CROUCH_END ? 0.09 : 0.1;
      this.bramaActor.anim = {
        sheet: struggleSheet,
        frame: struggleFrame,
        frameWidth: 80,
        frameHeight: 64
      };

      if (!this.arrestShackled && t >= ARREST_SHACKLE_T) {
        this.arrestShackled = true;
        this.audio.playIronShackle();
        // Hening dramatis: seluruh musik berhenti total.
        this.audio.stopBgm();
        this.camera.shake(3.2, 0.45);
        this.spawnSparks(bramaX - 4, 198, '#cfe4ff', 8);
        this.spawnDust(bramaX, 226, 0, 4, '#cfc3b0');
      }
    }

    // --- Guards: march in, seize the shoulders, then the elite guard spears him.
    const marchP = this.easeInOutSine(
      Math.min(1, Math.max(0, (t - ARREST_RETREAT_SEC) / ARREST_MARCH_SEC))
    );
    const leftTarget = bramaX - ARREST_SPREAD;
    const rightTarget = bramaX + ARREST_SPREAD;
    this.guardLeftActor.alpha = 1;
    this.guardRightActor.alpha = 1;

    if (t < ARREST_MARCH_END) {
      this.guardLeftActor.x = 278 + (leftTarget - 278) * marchP;
      this.guardLeftActor.facing = 'right';
      this.guardLeftActor.lean = 0;
      this.guardLeftActor.anim = {
        sheet: 'penjaga_walk',
        frame: Math.floor(t * 7.5) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      this.guardRightActor.x = 325 + (rightTarget - 325) * marchP;
      this.guardRightActor.facing = 'right';
      this.guardRightActor.lean = 0;
      this.guardRightActor.anim = {
        sheet: 'pengawal_elit_walk',
        frame: Math.floor(t * 7.5) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
    } else {
      const grabP = this.easeInOutSine(Math.min(1, (t - ARREST_MARCH_END) / 0.45));
      const leftX = leftTarget + (ARREST_SPREAD - ARREST_GRAB_SPREAD) * grabP;
      const rightX = rightTarget - (ARREST_SPREAD - ARREST_GRAB_SPREAD) * grabP;
      this.guardLeftActor.x = leftX;
      this.guardLeftActor.facing = 'right';
      this.guardLeftActor.lean = 0.09 * grabP;
      this.guardLeftActor.anim = {
        sheet: 'penjaga_grab',
        frame: Math.floor(this.elapsed * 6.4) % 4,
        frameWidth: 64,
        frameHeight: 64
      };

      if (t < ARREST_THRUST_T) {
        const idleFrame = Math.floor(this.elapsed * 6.4) % 8;
        if (t < ARREST_WINDUP_T) {
          this.guardRightActor.x = rightX;
          this.guardRightActor.facing = 'left';
          this.guardRightActor.lean = 0.09 * grabP;
          this.guardRightActor.anim = {
            sheet: 'pengawal_elit_idle',
            frame: idleFrame,
            frameWidth: 80,
            frameHeight: 64
          };
        } else {
          const windP = Math.min(1, (t - ARREST_WINDUP_T) / (ARREST_THRUST_T - ARREST_WINDUP_T));
          this.guardRightActor.x = rightX + 4 * windP;
          this.guardRightActor.facing = 'left';
          this.guardRightActor.lean = -0.12 * (1 - windP);
          this.guardRightActor.anim = {
            sheet: 'pengawal_elit_windup',
            frame: Math.min(7, Math.floor(windP * 8)),
            frameWidth: 80,
            frameHeight: 64
          };
        }
      } else {
        const thrustP = Math.min(1, (t - ARREST_THRUST_T) / (ARREST_THRUST_END - ARREST_THRUST_T));
        this.guardRightActor.x = rightX + 6 * thrustP;
        this.guardRightActor.facing = 'left';
        this.guardRightActor.lean = 0.1;
        this.guardRightActor.anim = {
          sheet: 'pengawal_elit_thrust',
          frame: Math.min(7, 1 + Math.floor(thrustP * 7)),
          frameWidth: 80,
          frameHeight: 64
        };
        if (!this.arrestThrustDone && thrustP > 0.55) {
          this.arrestThrustDone = true;
          this.camera.shake(2.4, 0.22);
          this.camera.kick(4, 0);
          this.spawnSparks(bramaX - 6, 200, '#ffd875', 9);
          this.audio.playSwordClash();
        }
      }
    }

    // --- Asep & Surni: rooted in place, a small flinch, then a slow fade into the
    // background while the guards seize Brama. No sprint / recoil translation.
    const duoAlpha =
      t < ARREST_DUO_FADE_START
        ? 1
        : Math.max(
            0,
            1 - (t - ARREST_DUO_FADE_START) / (ARREST_DUO_FADE_END - ARREST_DUO_FADE_START)
          );
    const flinchP = Math.sin(
      Math.min(1, Math.max(0, (t - ARREST_DUO_HOLD_SEC) / ARREST_DUO_FLINCH_SEC)) * Math.PI
    );

    this.asepActor.hidden = false;
    this.asepActor.x = this.arrestFromAsepX;
    this.asepActor.facing = 'right';
    this.asepActor.alpha = duoAlpha;
    this.asepActor.lean = -0.07 * flinchP;
    this.asepActor.yOffset = Math.round(2 * flinchP);
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1 - 0.04 * flinchP;
    this.asepActor.anim = {
      sheet: 'asep_unarmed_idle',
      frame: Math.floor(this.elapsed * 3.8) % 4,
      frameWidth: 64,
      frameHeight: 64
    };

    this.surniActor.hidden = false;
    this.surniActor.x = this.arrestFromSurniX;
    this.surniActor.facing = 'left';
    this.surniActor.alpha = duoAlpha;
    this.surniActor.lean = 0.07 * flinchP;
    this.surniActor.yOffset = Math.round(2 * flinchP);
    this.surniActor.scaleX = 1;
    this.surniActor.scaleY = 1 - 0.04 * flinchP;
    this.surniActor.anim = {
      sheet: 'surni_idle_battle',
      frame: Math.floor(this.elapsed * 4.5) % 8,
      frameWidth: 64,
      frameHeight: 64
    };

    if (!this.arrestCgStarted && t >= ENDING_C_ARREST_TIME) {
      this.arrestCgStarted = true;
      this.phase = 'ending_c_arrest_cg';
      this.showActionCg('ending_c_arrest');
      this.els.cg.overlay.classList.add('is-dialogue-backdrop');
      this.dialogue.start(getEndingCArrestLines(), () => this.beginEndingCRelief());
    }
  }

  private beginEndingCRelief(): void {
    this.phase = 'ending_c_relief';
    this.phaseTimer = 0;
    this.vfx.props = this.vfx.props.filter((prop) => prop.kind !== 'decree_letter');
    this.els.cg.overlay.classList.remove('is-dialogue-backdrop');
    this.els.cg.overlay.classList.add('is-fading-out');
    this.cgFadeOutTimer = 1.2;
    this.cgShown = false;

    // Guards drag Brama out of the hall in heavy silence, wrists still cuffed.
    this.bramaActor.hidden = false;
    this.bramaActor.kneeling = false;
    this.bramaActor.yOffset = 0;
    this.bramaActor.lean = 0;
    this.bramaActor.alpha = 1;
    this.bramaActor.x = this.arrestFromBramaX;
    this.bramaActor.facing = 'left';
    this.bramaActor.anim = { sheet: 'brama_arrest_escort', frame: 0, frameWidth: 80, frameHeight: 64 };

    this.guardLeftActor.hidden = false;
    this.guardLeftActor.alpha = 1;
    this.guardLeftActor.x = this.arrestFromBramaX - 30;
    this.guardLeftActor.facing = 'left';
    this.guardLeftActor.lean = 0;
    this.guardRightActor.hidden = false;
    this.guardRightActor.alpha = 1;
    this.guardRightActor.x = this.arrestFromBramaX + 30;
    this.guardRightActor.facing = 'left';
    this.guardRightActor.lean = 0;
    this.endingCEscortPhase = 0;
    this.endingCEscortPrevX = this.arrestFromBramaX;

    this.surniActor.hidden = false;
    this.surniActor.alpha = undefined;
    this.asepActor.alpha = undefined;

    this.dialogue.start(getEndingCReliefLines(this.flags), () => this.beginEndingCScubaDance());
  }

  private updateEndingCRelief(dt: number): void {
    this.phaseTimer += dt;
    const t = this.phaseTimer;
    const escortP = this.easeInOutSine(Math.min(1, t / 6.0));
    const raphX = this.arrestFromBramaX + (120 - this.arrestFromBramaX) * escortP;
    const fadeAlpha = t >= 4.8 ? Math.max(0, 1 - (t - 4.8) / 1.4) : 1;

    // Walk cycles advance with actual escort distance so the dragged steps stay in
    // sync with the slow ease-in-out walk-out (no constant-rate moonwalk feel).
    this.endingCEscortPhase += Math.abs(raphX - this.endingCEscortPrevX) * 0.16;
    this.endingCEscortPrevX = raphX;
    const escortFrame = Math.floor(this.endingCEscortPhase);

    this.bramaActor.x = raphX;
    this.bramaActor.alpha = fadeAlpha;
    this.bramaActor.anim = {
      sheet: 'brama_arrest_escort',
      frame: escortFrame % 6,
      frameWidth: 80,
      frameHeight: 64
    };
    this.guardLeftActor.x = raphX - 28;
    this.guardLeftActor.alpha = fadeAlpha;
    this.guardLeftActor.anim = {
      sheet: 'penjaga_walk',
      frame: (escortFrame + 2) % 8,
      frameWidth: 64,
      frameHeight: 64
    };
    this.guardRightActor.x = raphX + 30;
    this.guardRightActor.alpha = fadeAlpha;
    this.guardRightActor.anim = {
      sheet: 'pengawal_elit_walk',
      frame: (escortFrame + 5) % 8,
      frameWidth: 80,
      frameHeight: 64
    };
    if (fadeAlpha <= 0) {
      this.bramaActor.hidden = true;
      this.guardLeftActor.hidden = true;
      this.guardRightActor.hidden = true;
    }

    this.asepActor.x = this.arrestFromAsepX;
    this.asepActor.facing = 'right';
    this.asepActor.anim = {
      sheet: 'asep_unarmed_idle',
      frame: Math.floor(this.elapsed * 3.8) % 4,
      frameWidth: 64,
      frameHeight: 64
    };
    this.surniActor.x = this.arrestFromSurniX;
    this.surniActor.facing = 'left';
    this.surniActor.anim = {
      sheet: 'surni_idle_battle',
      frame: Math.floor(this.elapsed * 4.5) % 8,
      frameWidth: 64,
      frameHeight: 64
    };
  }

  private beginEndingCScubaDance(): void {
    this.phase = 'ending_c_scuba_dance';
    this.phaseTimer = 0;
    this.scubaDanceStartTriggered = false;
    this.scubaDanceCooldownTriggered = false;
    this.scubaDanceCooldownAt = 0;
    this.scubaSparkAccum = 0;

    if (this.bramaActor) {
      this.bramaActor.hidden = true;
    }
    if (this.guardLeftActor) {
      this.guardLeftActor.hidden = true;
    }
    if (this.guardRightActor) {
      this.guardRightActor.hidden = true;
    }

    this.asepActor.hidden = false;
    this.asepActor.alpha = undefined;
    this.asepActor.x = this.arrestFromAsepX;
    this.asepActor.facing = 'right';
    this.asepActor.yOffset = 0;
    this.asepActor.lean = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    this.asepActor.anim = { sheet: 'asep_unarmed_walk', frame: 0, frameWidth: 64, frameHeight: 64 };

    this.surniActor.hidden = false;
    this.surniActor.alpha = undefined;
    this.surniActor.x = this.arrestFromSurniX;
    this.surniActor.facing = 'left';
    this.surniActor.yOffset = 0;
    this.surniActor.lean = 0;
    this.surniActor.scaleX = 1;
    this.surniActor.scaleY = 1;
    this.surniActor.anim = { sheet: 'surni_idle_battle', frame: 0, frameWidth: 64, frameHeight: 64 };

    const centerX = (this.arrestFromAsepX + this.arrestFromSurniX) * 0.5;
    this.scubaBubbleActor = {
      id: 'cat_scuba_bubble',
      visual: 'warga',
      x: centerX,
      yOffset: -46,
      facing: 'right',
      pose: 'idle',
      hidden: true,
      alpha: 0,
      scaleX: 0.5,
      scaleY: 0.5,
      anim: {
        sheet: 'cat_scuba_bubble',
        frame: 0,
        frameWidth: SCUBA_BUBBLE_META.frameWidth,
        frameHeight: SCUBA_BUBBLE_META.frameHeight
      }
    };
    this.vfx.actorOverrides = [
      this.guardLeftActor,
      this.guardRightActor,
      this.bramaActor,
      this.asepActor,
      this.surniActor,
      this.scubaBubbleActor
    ];
  }

  private updateEndingCScubaDance(dt: number): void {
    this.phaseTimer += dt;
    const t = this.phaseTimer;

    if (this.bramaActor) {
      this.bramaActor.hidden = true;
    }
    if (this.guardLeftActor) {
      this.guardLeftActor.hidden = true;
    }
    if (this.guardRightActor) {
      this.guardRightActor.hidden = true;
    }

    const surniX = this.arrestFromSurniX;
    const asepTargetX = surniX - 28;

    this.surniActor.x = surniX;
    this.asepActor.yOffset = 0;
    this.asepActor.lean = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    this.surniActor.yOffset = 0;
    this.surniActor.lean = 0;
    this.surniActor.scaleX = 1;
    this.surniActor.scaleY = 1;

    if (t < 2.4) {
      const p = this.easeInOutSine(Math.min(1, t / 2.4));
      this.asepActor.x = this.arrestFromAsepX + (asepTargetX - this.arrestFromAsepX) * p;
      this.asepActor.facing = 'right';
      this.asepActor.anim = {
        sheet: 'asep_unarmed_walk',
        frame: Math.floor(t * 5.2) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      this.surniActor.facing = 'left';
      this.surniActor.anim = {
        sheet: 'surni_idle_battle',
        frame: Math.floor(this.elapsed * 4.5) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      return;
    }

    if (t < 3.15) {
      this.asepActor.x = asepTargetX;
      this.asepActor.facing = 'right';
      this.asepActor.anim = {
        sheet: 'asep_unarmed_idle',
        frame: Math.floor(this.elapsed * 4.2) % 4,
        frameWidth: 64,
        frameHeight: 64
      };
      this.surniActor.facing = 'left';
      this.surniActor.anim = {
        sheet: 'surni_idle_battle',
        frame: Math.floor(this.elapsed * 4.5) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      return;
    }

    if (!this.scubaDanceStartTriggered) {
      this.scubaDanceStartTriggered = true;
      // Cut BGM cleanly so scuba.mp3 drops with full comedic impact + camera zoom & shake
      this.audio.stopBgm();
      this.audio.playScubaDanceLoop();
      this.camera.shake(3.4, 0.28);
      this.vfx.flashColor = '#fff7df';
      this.vfx.flashAlpha = 0.26;
      this.spawnSparks(this.asepActor.x + 10, 188, '#ffd875', 18);
      this.spawnSparks(this.surniActor.x - 10, 188, '#f6c9d5', 18);
    }

    const SCUBA_BEAT_SEC = 60 / SCUBA_BPM; // musically synced to the scuba sheet meta
    const SCUBA_BAR_SEC = SCUBA_BEAT_SEC * 4; // 4 beats = 1 full left+right dance cycle
    const audioProg = this.audio.getScubaDanceProgress();
    const fallbackDanceT = t - 3.15;
    const beatTime = audioProg.isPlaying ? audioProg.currentTime : fallbackDanceT;
    const isDanceDone =
      this.scubaDanceCooldownTriggered ||
      audioProg.ended ||
      (audioProg.duration > 1 && audioProg.currentTime >= audioProg.duration - 0.12) ||
      fallbackDanceT >= 11.2;

    const scubaSheetFrame = (frameCount: number): number =>
      Math.min(frameCount - 1, Math.floor((beatTime / SCUBA_BAR_SEC) * frameCount) % frameCount);

    if (!isDanceDone) {
      const danceFrame = scubaSheetFrame(SCUBA_ASEP_META.frameCount);
      const surniFrame = scubaSheetFrame(SCUBA_SURNI_META.frameCount);
      const bubbleFrame = scubaSheetFrame(SCUBA_BUBBLE_META.frameCount);
      const swayX = Math.sin((beatTime / SCUBA_BAR_SEC) * Math.PI * 2) * 2.4;
      this.asepActor.x = asepTargetX + swayX;
      this.surniActor.x = surniX + swayX;
      this.asepActor.facing = 'right';
      this.surniActor.facing = 'right';
      this.asepActor.anim = {
        sheet: 'asep_scuba_dance',
        frame: danceFrame,
        frameWidth: SCUBA_ASEP_META.frameWidth,
        frameHeight: SCUBA_ASEP_META.frameHeight
      };
      this.surniActor.anim = {
        sheet: 'surni_scuba_dance',
        frame: surniFrame,
        frameWidth: SCUBA_SURNI_META.frameWidth,
        frameHeight: SCUBA_SURNI_META.frameHeight
      };

      if (this.scubaBubbleActor) {
        const popP = Math.min(1, fallbackDanceT / 0.28);
        const popScale =
          popP < 0.7 ? 0.45 + (popP / 0.7) * 0.65 : 1.1 - ((popP - 0.7) / 0.3) * 0.1;
        this.scubaBubbleActor.hidden = false;
        this.scubaBubbleActor.alpha = popP;
        this.scubaBubbleActor.scaleX = popScale;
        this.scubaBubbleActor.scaleY = popScale;
        // Bubble stays centered between the pair and only bobs smoothly on the beat.
        this.scubaBubbleActor.x = (asepTargetX + surniX) * 0.5;
        this.scubaBubbleActor.yOffset =
          -46 + Math.sin((beatTime / SCUBA_BEAT_SEC) * Math.PI * 2) * 1.8;
        this.scubaBubbleActor.facing = 'right';
        this.scubaBubbleActor.anim = {
          sheet: 'cat_scuba_bubble',
          frame: bubbleFrame,
          frameWidth: SCUBA_BUBBLE_META.frameWidth,
          frameHeight: SCUBA_BUBBLE_META.frameHeight
        };
      }

      this.scubaSparkAccum += dt;
      if (this.scubaSparkAccum >= SCUBA_BEAT_SEC) {
        this.scubaSparkAccum -= SCUBA_BEAT_SEC;
        const px = (asepTargetX + surniX) * 0.5 + (Math.random() - 0.5) * 70;
        const py = 156 + Math.random() * 44;
        this.spawnSparks(px, py, Math.random() < 0.5 ? '#ffd875' : '#f6c9d5', 3);
      }
      return;
    }

    if (!this.scubaDanceCooldownTriggered) {
      this.scubaDanceCooldownTriggered = true;
      this.scubaDanceCooldownAt = t;
      this.audio.stopScubaDanceLoop(true);
      this.camera.shake(2.2, 0.2);
      this.audio.playBgm('ending_c', { fadeInMs: 1100, volumeScale: 0.24 });
      this.spawnSparks((asepTargetX + surniX) * 0.5, 176, '#ffe9a8', 10);
      this.dialogue.start(getEndingCScubaCooldownLines(), () => this.beginEndingCDawn());
    }

    if (this.scubaBubbleActor) {
      const fadeP = Math.min(1, (t - this.scubaDanceCooldownAt) / 0.3);
      if (fadeP >= 1) {
        this.scubaBubbleActor.hidden = true;
        this.scubaBubbleActor.alpha = 0;
      } else {
        this.scubaBubbleActor.hidden = false;
        this.scubaBubbleActor.alpha = 1 - fadeP;
        this.scubaBubbleActor.scaleX = 1 - fadeP * 0.25;
        this.scubaBubbleActor.scaleY = 1 - fadeP * 0.25;
      }
    }

    this.asepActor.x = asepTargetX;
    this.asepActor.facing = 'right';
    this.asepActor.anim = {
      sheet: 'asep_unarmed_idle',
      frame: Math.floor(this.elapsed * 4.2) % 4,
      frameWidth: 64,
      frameHeight: 64
    };
    this.surniActor.facing = 'left';
    this.surniActor.anim = {
      sheet: 'surni_idle_battle',
      frame: Math.floor(this.elapsed * 4.5) % 8,
      frameWidth: 64,
      frameHeight: 64
    };
  }

  private beginEndingCDawn(): void {
    this.audio.stopScubaDanceLoop();
    if (this.scubaBubbleActor) {
      this.scubaBubbleActor.hidden = true;
    }
    this.transition.start(
      () => {
        this.callbacks.onSetStageLocation?.('teras_fajar');
        this.vfx.active = true;
        this.vfx.customScene = 'none';
        this.vfx.actorOverrides = [];
        this.vfx.props = [];
        this.vfx.speedlinesAlpha = 0;
        this.vfx.letterboxAlpha = 0;
        this.vfx.flashAlpha = 0;
        this.audio.playDawnBirds();
        this.audio.playBgm('taman_istana', { fadeInMs: 1400, volumeScale: 0.9 });
        this.phase = 'ending_c_cg';
        this.phaseTimer = 0;
        this.showActionCg('ending_c');
        this.els.cg.overlay.dataset.cg = 'c';
        this.els.cg.overlay.classList.add('is-dialogue-backdrop');
        this.dialogue.start(getEndingCDawnFormalLines(this.flags), () =>
          this.beginEndingCDawnRomance()
        );
      },
      { fadeOut: 0.9, hold: 0.35, fadeIn: 1.3 }
    );
  }

  private beginEndingCDawnRomance(): void {
    this.els.cg.overlay.classList.remove('is-dialogue-backdrop');
    this.els.cg.overlay.classList.add('is-fading-out');
    this.cgFadeOutTimer = 1.3;
    this.cgShown = false;

    this.phase = 'ending_c_dawn_romance';
    this.phaseTimer = 0;
    this.kissSpriteSwapped = false;
    this.kissSpriteStart = 0;
    this.dawnDialogueDone = false;
    this.kissCgCountdown = -1;
    this.kissChimePlayed = false;

    this.surniActor.hidden = true;
    this.bramaActor.hidden = true;
    this.guardLeftActor.hidden = true;
    this.guardRightActor.hidden = true;
    this.asepActor.hidden = true;

    const romanceSheet: BattleSheetId = this.assets.getBattleSheet('asep_surni_dawn_romance')
      ? 'asep_surni_dawn_romance'
      : 'asep_surni_reunion';
    this.dawnRomanceActor = {
      id: 'ending_c_dawn_pair',
      visual: 'asep',
      pose: 'idle',
      anim: { sheet: romanceSheet, frame: 0, frameWidth: 96, frameHeight: 64 },
      x: 280,
      facing: 'right'
    };
    this.vfx.actorOverrides = [this.dawnRomanceActor];

    this.dialogue.start(getEndingCDawnRomanceLines(this.flags), () => {
      this.dawnDialogueDone = true;
    });
  }

  private updateEndingCDawnRomance(dt: number): void {
    this.phaseTimer += dt;
    const actor = this.dawnRomanceActor;
    if (!actor) {
      return;
    }

    if (!this.kissSpriteSwapped) {
      // Embrace choreography plays out over the dawn dialogue; the sheet swaps to
      // the kiss choreography seamlessly once the dialogue is done AND the full
      // embrace beat has landed (kiss frame 0 mirrors the embrace hold pose).
      if (this.dawnDialogueDone && this.phaseTimer >= DAWN_ROMANCE_SEC) {
        this.swapDawnRomanceToKiss();
      }
      const sheet =
        this.assets.getBattleSheet('asep_surni_dawn_romance') ??
        this.assets.getBattleSheet('asep_surni_reunion');
      const maxFrames = sheet ? Math.max(1, Math.floor(sheet.width / 96)) : 10;
      const frame = Math.min(
        maxFrames - 1,
        Math.floor((this.phaseTimer / DAWN_ROMANCE_SEC) * maxFrames)
      );
      actor.anim = {
        sheet: actor.anim?.sheet ?? 'asep_surni_reunion',
        frame,
        frameWidth: 96,
        frameHeight: 64
      };
    } else {
      const kt = this.phaseTimer - this.kissSpriteStart;
      const sheet =
        this.assets.getBattleSheet('asep_surni_kiss') ??
        this.assets.getBattleSheet('asep_surni_dawn_romance');
      const maxFrames = sheet ? Math.max(1, Math.floor(sheet.width / 96)) : 12;
      const introFrames = Math.min(KISS_INTRO_FRAMES, Math.max(1, maxFrames - 2));
      let frame: number;
      if (kt < KISS_INTRO_SEC) {
        frame = Math.min(introFrames - 1, Math.floor((kt / KISS_INTRO_SEC) * introFrames));
      } else {
        const holdFrames = Math.max(1, maxFrames - introFrames);
        frame = introFrames + Math.floor(((kt - KISS_INTRO_SEC) / KISS_HOLD_SEC) % holdFrames);
      }
      actor.anim = {
        sheet: actor.anim?.sheet ?? 'asep_surni_kiss',
        frame,
        frameWidth: 96,
        frameHeight: 64
      };

      if (!this.kissChimePlayed && kt >= KISS_INTRO_SEC) {
        this.kissChimePlayed = true;
        this.audio.playKissChime();
        this.spawnSparks(280, 150, '#ffd875', 14);
        this.spawnSparks(280, 150, '#f6c9d5', 10);
        actor.glint = { color: '#ffe08a', intensity: 0.9, offsetX: 8, offsetY: -32 };
      } else if (this.kissChimePlayed && actor.glint) {
        actor.glint.intensity = Math.max(0, actor.glint.intensity - dt * 0.8);
        if (actor.glint.intensity <= 0.05) {
          actor.glint = undefined;
        }
      }

      if (this.kissCgCountdown >= 0) {
        this.kissCgCountdown -= dt;
        if (this.kissCgCountdown <= 0) {
          this.beginEndingCKissCg();
          return;
        }
      }
    }

    // Kelopak kamboja/emas beterbangan lembut di pendar cahaya pagi.
    this.cutsceneDustAccum += dt;
    if (this.cutsceneDustAccum >= 0.22) {
      this.cutsceneDustAccum = 0;
      const px = 280 + (Math.random() - 0.5) * 140;
      const py = 120 + Math.random() * 70;
      this.spawnSparks(px, py, Math.random() < 0.5 ? '#ffe0a8' : '#f6c9d5', 1);
    }
  }

  private swapDawnRomanceToKiss(): void {
    const actor = this.dawnRomanceActor;
    if (!actor) {
      return;
    }
    const kissSheet: BattleSheetId = this.assets.getBattleSheet('asep_surni_kiss')
      ? 'asep_surni_kiss'
      : 'asep_surni_dawn_romance';
    actor.anim = { sheet: kissSheet, frame: 0, frameWidth: 96, frameHeight: 64 };
    this.kissSpriteSwapped = true;
    this.kissSpriteStart = this.phaseTimer;
    this.audio.startDawnWindLoop();
    // Musik mekar penuh tepat di puncak pelukan.
    this.audio.playBgm('ending_c', { fadeInMs: 1400 });
    this.dialogue.start(
      [...getEndingCEmbraceLines(this.flags), ...getEndingCKissLines(this.flags)],
      () => {
        this.kissCgCountdown = KISS_HOLD_SEC;
      }
    );
  }

  private beginEndingCKissCg(): void {
    this.phase = 'ending_c_kiss_cg';
    this.phaseTimer = 0;
    if (this.dawnRomanceActor) {
      this.dawnRomanceActor.hidden = true;
    }
    this.audio.stopDawnWindLoop();
    this.audio.playBgm('ending_c', { fadeInMs: 1400 });
    this.showActionCg('ending_c_romance');
    this.els.cg.overlay.dataset.cg = 'c';
    this.els.cg.overlay.classList.add('is-dialogue-backdrop');
    this.dialogue.start(getEndingCKissCgLines(this.flags), () =>
      this.startEndingCCinematicCrawl()
    );
  }

  private beginCrawlOverlay(blocks: readonly CreatorCrawlBlock[]): void {
    this.phaseTimer = 0;
    this.crawlProgress = 0;
    this.crawlSpeedMult = 1;
    this.crawlDone = false;
    this.crawlSpeedUpKey = false;
    this.crawlSpeedUpPointer = false;

    this.vfx.criticalPulse = 0;
    this.vfx.phase3Atmosphere = false;
    this.vfx.spotlightAlpha = 0;
    this.vfx.letterboxAlpha = 0;
    this.vfx.props = [];
    this.vfx.actorOverrides = [];

    const { overlay, track, hint, continueHint } = this.els.endingCrawl;
    track.innerHTML = '';
    for (const block of blocks) {
      const div = document.createElement('div');
      div.className = block.isSignature ? 'crawl-block is-signature' : 'crawl-block';
      for (const line of block.lines) {
        const pEl = document.createElement('p');
        pEl.textContent = line;
        div.appendChild(pEl);
      }
      track.appendChild(div);
    }

    const isTouch = document.documentElement.classList.contains('is-touch-device');
    hint.textContent = isTouch ? 'Tahan »' : 'Tahan [Spasi] »';
    continueHint.textContent = isTouch ? 'Ketuk ›' : '[Spasi] ›';
    overlay.hidden = false;
    hint.hidden = false;
    continueHint.hidden = true;
    this.updateEndingCrawlLayout();
  }

  private updateEndingACinematicCrawl(dt: number): void {
    this.advanceCrawlProgress(dt, ENDING_A_CRAWL_DURATION);
    this.vfx.endingAPanProgress = Math.min(1, this.crawlProgress / 0.9);
    this.updateEndingCrawlLayout();
  }

  private updateEndingBCinematicCrawl(dt: number): void {
    this.advanceCrawlProgress(dt, ENDING_B_CRAWL_DURATION);
    this.vfx.endingBPanProgress = Math.min(1, this.crawlProgress / 0.9);
    this.updateEndingCrawlLayout();
  }

  private updateEndingCCinematicCrawl(dt: number): void {
    this.advanceCrawlProgress(dt, ENDING_C_CRAWL_DURATION);
    this.vfx.endingCPanProgress = Math.min(1, this.crawlProgress / 0.9);
    this.updateEndingCrawlLayout();
  }

  // ------------------------------------------------------------------ Ending D ("Pernikahan Berdarah")

  public jumpToEndingAHill(): void {
    if (this.transition.isActive) {
      return;
    }
    this.els.duel.defeatPanel.hidden = true;
    this.transition.start(
      () => {
        this.reset();
        this.flags.endingDRoute = false;
        this.vfx.active = true;
        this.vfx.customScene = 'ending_a_pan';
        this.vfx.endingAPanProgress = 0;
        this.vfx.actorOverrides = [];
        this.callbacks.onEnterEndingMode();
        this.audio.playBgm('ending_a');
        this.audio.playAmbient('bukit_lonceng');
        this.audio.playWeddingBell();
        this.phase = 'ending_a_cg';
        this.showCg('ending_a');
        this.finishCg();
      },
      { fadeOut: 0.45, hold: 0.25, fadeIn: 0.5 }
    );
  }

  private buildWeddingGuests(): CutsceneActor[] {
    const placements: { x: number; variant: 'pria' | 'wanita'; visual: 'warga' | 'pelayan' }[] = [
      { x: 120, variant: 'pria', visual: 'warga' },
      { x: 146, variant: 'wanita', visual: 'pelayan' },
      { x: 172, variant: 'pria', visual: 'warga' },
      { x: 198, variant: 'wanita', visual: 'pelayan' },
      { x: 660, variant: 'pria', visual: 'warga' },
      { x: 690, variant: 'wanita', visual: 'pelayan' },
      { x: 720, variant: 'pria', visual: 'warga' },
      { x: 750, variant: 'wanita', visual: 'pelayan' }
    ];
    const actors = placements.map((p, i) => ({
      id: `ending_d_guest_${i}`,
      visual: p.visual,
      pose: 'idle' as const,
      anim: {
        sheet: (p.variant === 'pria'
          ? 'bangsawan_pria_idle'
          : 'bangsawan_wanita_idle') as BattleSheetId,
        frame: i % 8,
        frameWidth: 64,
        frameHeight: 64
      },
      x: p.x,
      yOffset: 0,
      facing: (p.x < 455 ? 'right' : 'left') as Direction,
      scaleX: 0.95,
      scaleY: 0.95,
      flash: 0.14,
      flashColor: '#ffd478'
    }));
    this.guestBaseX = placements.map((p) => p.x);
    this.guestCower = 0;
    this.guestsShocked = false;
    return actors;
  }

  private getGuestSheet(guest: CutsceneActor, alarmed: boolean): BattleSheetId {
    const wanita = guest.visual === 'pelayan';
    if (alarmed) {
      return wanita ? 'bangsawan_wanita_shock' : 'bangsawan_pria_shock';
    }
    return wanita ? 'bangsawan_wanita_idle' : 'bangsawan_pria_idle';
  }

  private animateGuests(tremble: boolean): void {
    const alarmed = this.guestsShocked || this.guestCower > 0;
    for (let i = 0; i < this.guestActors.length; i++) {
      const guest = this.guestActors[i];
      const baseX = this.guestBaseX[i] ?? guest.x;
      const away = baseX < 447 ? -1 : 1;
      const cowerX = (this.guestCower * 5.5 + (this.guestsShocked ? 8 : 0)) * away;
      const targetX = baseX + cowerX;
      guest.x += (targetX - guest.x) * 0.16;
      guest.anim = {
        sheet: this.getGuestSheet(guest, alarmed),
        frame: Math.floor(this.elapsed * (alarmed ? 9.5 : 5.2) + i * 1.7) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      guest.shiftX = tremble ? Math.sin(this.elapsed * 12 + i) * 0.8 : 0;
      guest.yOffset = (guest.yOffset ?? 0) * 0.82;
      if (Math.abs(guest.yOffset) < 0.1) {
        guest.yOffset = 0;
      }
      if (guest.flash !== undefined) {
        guest.flash = Math.max(0, guest.flash - 0.04);
      }
    }
  }

  private triggerGuestShock(): void {
    this.guestsShocked = true;
    for (const guest of this.guestActors) {
      guest.flash = Math.max(guest.flash ?? 0, 0.32);
      guest.flashColor = '#ffd478';
      guest.yOffset = -2;
    }
  }

  private cowerWeddingGuests(): void {
    this.guestCower = Math.min(6, this.guestCower + 1);
    for (const guest of this.guestActors) {
      guest.flash = Math.max(guest.flash ?? 0, 0.24);
      guest.flashColor = '#ffe6b0';
    }
  }

  private updateEndingDBreach(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, Math.max(0, this.phaseTimer / ENDING_D_BREACH_TIME));

    this.animateGuests(false);
    for (const g of this.guestActors) {
      g.facing = 'left';
      g.flash = Math.max(0, (g.flash ?? 0) - dt * 1.8);
    }

    this.surniActor.anim = {
      sheet: 'surni_wedding_idle',
      frame: Math.floor(this.elapsed * 6) % 8,
      frameWidth: 64,
      frameHeight: 64
    };
    this.bramaActor.anim = {
      sheet: 'brama_wedding_idle',
      frame: Math.floor(this.elapsed * 6) % 8,
      frameWidth: 80,
      frameHeight: 64
    };

    const runEase = this.easeOutCubic(Math.min(1, p / 0.72));
    const prevX = this.asepActor.x;
    this.asepActor.x = 168 + (300 - 168) * runEase;
    this.asepActor.facing = 'right';
    // Run-cycle frames advance with actual distance covered, so legs never desync
    // from the decelerating slide-in (and freeze naturally as he comes to a stop).
    this.endingDBreachRunPhase += Math.abs(this.asepActor.x - prevX) * 0.12;
    this.asepActor.yOffset = 0;
    this.asepActor.anim = {
      sheet: 'asep_wedding_run',
      frame: Math.floor(this.endingDBreachRunPhase) % 6,
      frameWidth: 64,
      frameHeight: 64
    };

    if (!this.endingDBreachDustDone && p >= 0.1) {
      this.endingDBreachDustDone = true;
      this.camera.shake(6.5, 0.4);
      this.audio.playHeavyStomp();
      this.spawnDust(176, 224, 1, 12, '#d4c9b8');
      this.spawnRing(176, 220, 8, 52, '#f3e4c0', 3, 0.4);
    }

    if (!this.endingDBreachPetalsDone && p >= 0.32) {
      this.endingDBreachPetalsDone = true;
      this.spawnWeddingPetals(196, 210, 26);
      this.triggerGuestShock();
    }

    this.cutsceneDustAccum += dt;
    if (this.cutsceneDustAccum >= 0.12 && p < 0.9) {
      this.cutsceneDustAccum = 0;
      this.spawnDust(this.asepActor.x - 6, 228, 1, 1, '#cfc3b0');
    }

    if (p >= 1) {
      this.asepActor.x = 300;
      this.asepActor.yOffset = 0;
      this.spawnDust(300, 228, 1, 6, '#d4c9b8');
      this.asepActor.anim = { sheet: 'asep_wedding_guard', frame: 0, frameWidth: 64, frameHeight: 64 };
      for (const g of this.guestActors) {
        g.facing = g.x < 447 ? 'right' : 'left';
      }
      this.camera.shake(3, 0.18);
      this.phase = 'ending_d_intro_dialogue';
      this.dialogue.start(getEndingDIntroLines(this.flags), () => this.beginEndingDQte());
    }
  }

  private spawnWeddingPetals(x: number, y: number, count: number): void {
    const colors = ['#fff6e0', '#ffe9b0', '#ffd0d8', '#f6e6bf'];
    for (let i = 0; i < count; i++) {
      const life = 0.9 + Math.random() * 0.9;
      this.vfx.dusts.push({
        x: x + (Math.random() - 0.5) * 70,
        y: y - Math.random() * 46,
        vx: (Math.random() - 0.5) * 34 + 10,
        vy: -8 - Math.random() * 22,
        radius: 1.2 + Math.random() * 1.3,
        grow: 0.5 + Math.random() * 0.8,
        color: colors[i % colors.length],
        life,
        maxLife: life
      });
    }
  }

  private startEndingD(): void {
    this.flags.endingDRoute = true;
    this.transition.start(
      () => {
        this.reset();
        this.flags.endingDRoute = true;
        this.flags.bramaUnmasked = false;
        this.duelMode = 'boss';
        this.setupActors(300, 515, SURNI_X, false);
        this.guestActors = this.buildWeddingGuests();
        // Breach entrance: Asep bursts in from the left door, off-screen at first.
        this.asepActor.x = 168;
        this.asepActor.anim = { sheet: 'asep_wedding_run', frame: 0, frameWidth: 64, frameHeight: 64 };
        for (const g of this.guestActors) {
          g.facing = 'left';
        }
        this.vfx.active = true;
        this.vfx.customScene = 'none';
        this.vfx.actorOverrides = [
          ...this.guestActors,
          this.surniActor,
          this.bramaActor,
          this.asepActor
        ];
        this.audio.stopAmbient();
        this.audio.playBgm('battle');
        this.audio.playWeddingBell();
        this.callbacks.onEnterCinematic();
        this.camera.snap(360, 860);
        this.phase = 'ending_d_breach';
        // Offset the timer so the breach choreography reads clearly during the fade-in.
        this.phaseTimer = -0.85;
        this.endingDBreachDustDone = false;
        this.endingDBreachPetalsDone = false;
        this.endingDBreachRunPhase = 0;
      },
      { fadeOut: 0.5, hold: 0.3, fadeIn: 0.6 }
    );
  }

  private beginEndingDQte(): void {
    this.phase = 'ending_d_qte';
    this.phaseTimer = 0;
    this.qteIndex = 0;
    this.qteTimer = ENDING_D_QTE[0].window;
    this.qteArmDelay = 0.12;
    this.qteMissCount = 0;
    this.qteStaggerTimer = 0;
    this.qteSlowMoTimer = 0;
    this.qteAnimClock = 0;

    this.qteGuardActors = [
      {
        id: 'ending_d_guard_0',
        visual: 'pengawal_elit',
        pose: 'idle',
        anim: { sheet: 'pengawal_elit_windup', frame: 2, frameWidth: 80, frameHeight: 64 },
        x: 348,
        facing: 'left',
        alert: true
      },
      {
        id: 'ending_d_guard_1',
        visual: 'pengawal_elit',
        pose: 'idle',
        anim: { sheet: 'pengawal_elit_idle', frame: 1, frameWidth: 80, frameHeight: 64 },
        x: 258,
        facing: 'right'
      },
      {
        id: 'ending_d_guard_2',
        visual: 'pengawal_elit',
        pose: 'idle',
        anim: { sheet: 'pengawal_elit_idle', frame: 3, frameWidth: 80, frameHeight: 64 },
        x: 392,
        facing: 'left'
      },
      {
        id: 'ending_d_guard_3',
        visual: 'pengawal_elit',
        pose: 'idle',
        anim: { sheet: 'pengawal_elit_idle', frame: 5, frameWidth: 80, frameHeight: 64 },
        x: 438,
        facing: 'left'
      }
    ];

    this.vfx.actorOverrides = [
      ...this.guestActors,
      ...this.qteGuardActors,
      this.surniActor,
      this.bramaActor,
      this.asepActor
    ];

    this.els.duel.root.dataset.phase = 'qte';
    this.els.duel.acceptButton.hidden = true;
    this.setHudVisible(true);
    this.callbacks.onDuelActiveChange(true);
    this.presentCurrentQtePrompt();
  }

  private presentCurrentQtePrompt(): void {
    const prompt = ENDING_D_QTE[this.qteIndex];
    const guard = this.qteGuardActors[this.qteIndex];
    if (!prompt || !guard) {
      return;
    }
    this.asepActor.facing = guard.x >= this.asepActor.x ? 'right' : 'left';
    this.popBanner(`${prompt.label} ${prompt.keyHint}`, 'big');
    this.pushText(this.asepActor.x, 152, prompt.label, '#ffd875', 11);
    this.audio.playQtePrompt();
    this.camera.pulseZoom(1.08, 0.6);
    this.spawnWeddingPetals(this.asepActor.x, 196, 10);
    this.qteSlowMoTimer = 0.35;
  }

  private updateEndingDQte(dt: number, input: Readonly<InputState>): void {
    const staggering = this.qteStaggerTimer > 0;
    const slowMoTimerActive = this.qteSlowMoTimer > 0;
    const animDt = slowMoTimerActive ? dt * 0.45 : dt;
    this.qteSlowMoTimer = Math.max(0, this.qteSlowMoTimer - dt);
    this.qteAnimClock += animDt;

    this.animateGuests(true);
    this.asepActor.anim = staggering
      ? {
          sheet: 'asep_wedding_guard',
          frame: Math.min(7, Math.floor((1 - this.qteStaggerTimer / 0.5) * 8)),
          frameWidth: 64,
          frameHeight: 64
        }
      : {
          sheet: 'asep_wedding_guard',
          frame: Math.floor(this.qteAnimClock * 8) % 8,
          frameWidth: 64,
          frameHeight: 64
        };
    this.bramaActor.anim = {
      sheet: 'brama_wedding_idle',
      frame: Math.floor(this.qteAnimClock * 6) % 8,
      frameWidth: 80,
      frameHeight: 64
    };
    this.surniActor.anim = {
      sheet: 'surni_wedding_idle',
      frame: Math.floor(this.qteAnimClock * 7) % 8,
      frameWidth: 64,
      frameHeight: 64
    };

    for (let i = 0; i < this.qteGuardActors.length; i++) {
      const g = this.qteGuardActors[i];
      if (i < this.qteIndex) {
        g.alert = false;
        g.glint = undefined;
        g.anim = { sheet: 'pengawal_elit_down', frame: 4, frameWidth: 80, frameHeight: 64 };
      } else if (i === this.qteIndex && !staggering) {
        const prompt = ENDING_D_QTE[this.qteIndex];
        const progress = 1 - Math.max(0, this.qteTimer) / Math.max(0.1, prompt.window);
        g.alert = true;
        g.glint = { color: '#ffe08a', intensity: 0.45 + 0.55 * progress, offsetX: 18, offsetY: -34 };
        g.anim = {
          sheet: 'pengawal_elit_windup',
          frame: Math.min(7, Math.floor(progress * 8)),
          frameWidth: 80,
          frameHeight: 64
        };
      } else {
        g.alert = false;
        g.glint = undefined;
        g.anim = {
          sheet: 'pengawal_elit_idle',
          frame: Math.floor(this.qteAnimClock * 6.5 + i * 2) % 8,
          frameWidth: 80,
          frameHeight: 64
        };
      }
    }

    if (staggering) {
      this.qteStaggerTimer = Math.max(0, this.qteStaggerTimer - dt);
      if (this.qteStaggerTimer <= 0) {
        this.qteTimer = ENDING_D_QTE[this.qteIndex].window;
        this.qteArmDelay = 0.25;
        this.presentCurrentQtePrompt();
      }
      return;
    }

    if (this.qteArmDelay > 0) {
      this.qteArmDelay = Math.max(0, this.qteArmDelay - dt);
      return;
    }

    this.qteTimer -= dt;
    const prompt = ENDING_D_QTE[this.qteIndex];
    const anyPressed = input.attackPressed || input.parryPressed || input.dashPressed;

    if (anyPressed) {
      const matched =
        (prompt.kind === 'attack' && input.attackPressed && !input.parryPressed && !input.dashPressed) ||
        (prompt.kind === 'parry' && input.parryPressed && !input.attackPressed && !input.dashPressed) ||
        (prompt.kind === 'dash' && input.dashPressed && !input.attackPressed && !input.parryPressed);
      if (matched && this.qteTimer > 0) {
        this.triggerEndingDQteSlash();
      } else {
        this.staggerEndingDQte();
      }
      return;
    }

    if (this.qteTimer <= 0) {
      this.staggerEndingDQte();
    }
  }

  private staggerEndingDQte(): void {
    this.qteMissCount += 1;
    this.audio.playQteMiss();
    this.camera.shake(5, 0.25);
    this.vfx.flashColor = '#ff2b40';
    this.vfx.flashAlpha = 0.4;
    this.vfx.speedlinesAlpha = 0;
    this.popBanner('TERLENA! COBA LAGI', 'big');
    this.pushText(this.asepActor.x, 160, 'TERLENA!', '#ff7a86', 10);

    if (this.qteMissCount >= 3) {
      this.failEndingD('qte');
      return;
    }

    this.qteStaggerTimer = 0.5;
    this.asepActor.anim = { sheet: 'asep_wedding_guard', frame: 0, frameWidth: 64, frameHeight: 64 };
  }

  private triggerEndingDQteSlash(): void {
    const guard = this.qteGuardActors[this.qteIndex];
    const dir = guard.x >= this.asepActor.x ? 1 : -1;
    this.asepActor.facing = dir >= 0 ? 'right' : 'left';
    this.qteSlashFromX = this.asepActor.x;
    this.qteSlashTargetX = guard.x - dir * 22;
    this.qteSlashLaunchDustDone = false;
    this.asepActor.yOffset = 0;

    guard.alert = false;
    guard.glint = undefined;
    guard.flash = 0.7;
    guard.flashColor = '#ffffff';
    guard.anim = { sheet: 'pengawal_elit_down', frame: 0, frameWidth: 80, frameHeight: 64 };
    // Knocked back away from Asep while the wedding guests shrink toward the pillars
    guard.x = guard.x + dir * 10;
    this.cowerWeddingGuests();
    this.triggerGuestShock();

    const slashStep = (this.qteIndex % 3) + 1;
    this.audio.playSlash(slashStep);
    this.audio.playQteSuccess();
    this.audio.playBladeHit(true);
    this.spawnArcSlash(guard.x, 192, 38, 26, -1.35, 0.85, '#ffd875', '#ffffff', 7, dir, 0.28);
    this.spawnDirectionalSparks(guard.x, 192, dir, '#ffd875', 22);
    this.spawnDust(guard.x, 224, dir, 6, '#d4c9b8');
    // Altar petals erupt around the breach of each guard.
    this.spawnWeddingPetals(guard.x, 205, 16);
    this.camera.shake(4.5, 0.22);
    this.hitStopTimer = 0.14;
    this.camera.pulseZoom(1.14, 0.35);
    this.triggerRgbSplit(120);
    this.popBanner('PERFECT!', 'gold');

    this.phase = 'ending_d_qte_slash';
    this.phaseTimer = 0;
  }

  private updateEndingDQteSlash(dt: number): void {
    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / ENDING_D_QTE_SLASH_TIME);
    const guard = this.qteGuardActors[this.qteIndex];

    this.animateGuests(true);
    this.bramaActor.anim = {
      sheet: 'brama_wedding_idle',
      frame: Math.floor(this.elapsed * 6) % 8,
      frameWidth: 80,
      frameHeight: 64
    };
    this.surniActor.anim = {
      sheet: 'surni_wedding_idle',
      frame: Math.floor(this.elapsed * 7) % 8,
      frameWidth: 64,
      frameHeight: 64
    };

    const moveEase = this.easeOutCubic(Math.min(1, p / 0.45));
    const moveDir = this.qteSlashTargetX >= this.qteSlashFromX ? 1 : -1;
    this.asepActor.x = this.qteSlashFromX + (this.qteSlashTargetX - this.qteSlashFromX) * moveEase;
    this.asepActor.yOffset = -Math.sin(Math.min(1, p / 0.45) * Math.PI) * 8;
    this.asepActor.anim = {
      sheet: 'asep_wedding_rush',
      frame: Math.min(7, Math.floor(p * 8)),
      frameWidth: 64,
      frameHeight: 64
    };
    if (!this.qteSlashLaunchDustDone) {
      this.qteSlashLaunchDustDone = true;
      this.spawnDust(this.asepActor.x, 224, -moveDir, 6, '#d4c9b8');
    }

    if (guard) {
      guard.flash = Math.max(0, 0.65 * (1 - p * 2.2));
      guard.anim = {
        sheet: 'pengawal_elit_down',
        frame: Math.min(4, Math.floor(p * 5)),
        frameWidth: 80,
        frameHeight: 64
      };
    }

    if (p >= 1) {
      this.asepActor.yOffset = 0;
      if (guard) {
        guard.flash = 0;
        guard.anim = { sheet: 'pengawal_elit_down', frame: 4, frameWidth: 80, frameHeight: 64 };
      }
      this.qteIndex += 1;
      if (this.qteIndex >= ENDING_D_QTE.length) {
        this.setHudVisible(false);
        this.callbacks.onDuelActiveChange(false);
        this.els.duel.root.removeAttribute('data-phase');
        this.asepActor.anim = { sheet: 'asep_wedding_guard', frame: 0, frameWidth: 64, frameHeight: 64 };
        this.asepActor.facing = 'right';
        this.phase = 'ending_d_qte_dialogue';
        this.dialogue.start(getEndingDQteVictoryLines(), () => {
          this.phase = 'ending_d_duel_intro';
          this.dialogue.start(getEndingDDuelIntroLines(), () => {
            this.qteGuardActors = [];
            this.vfx.actorOverrides = [
              ...this.guestActors,
              this.surniActor,
              this.bramaActor,
              this.asepActor
            ];
            this.beginEndingDDuel();
          });
        });
      } else {
        this.phase = 'ending_d_qte';
        this.qteTimer = ENDING_D_QTE[this.qteIndex].window;
        this.qteArmDelay = 0.12;
        this.presentCurrentQtePrompt();
      }
    }
  }

  private startEndingDBetrayal(): void {
    this.phase = 'ending_d_betrayal';
    this.phaseTimer = 0;
    this.endingDBetrayalImpacted = false;
    this.endingDBetrayalWarningShown = false;
    this.endingDShockFlashDone = false;
    this.endingDBramaTurnAccentDone = false;
    this.vfx.criticalPulse = 0;
    this.vfx.speedlinesAlpha = 0;
    this.setHudVisible(false);
    this.callbacks.onDuelActiveChange(false);
    this.callbacks.onEnterEndingMode();
    this.audio.stopBgm();
    this.neutralizeAnim();
    this.asepActor.x = FINAL_ASEP_X;
    this.asepActor.facing = 'right';
    this.asepActor.anim = { sheet: 'asep_wedding_guard', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.bramaActor.x = FINAL_BRAMA_KNEEL_X;
    this.bramaActor.facing = 'left';
    this.bramaActor.pose = 'unmasked';
    this.bramaActor.darkAura = false;
    this.bramaActor.anim = { sheet: 'brama_wedding_kneel_stagger', frame: 5, frameWidth: 80, frameHeight: 64 };
    this.surniActor.x = SURNI_CLIMAX_X;
    this.surniActor.facing = 'left';
    this.surniActor.anim = { sheet: 'surni_wedding_idle', frame: 0, frameWidth: 64, frameHeight: 64 };
    this.vfx.props = [];
    this.spawnProp('brama_sword', FINAL_BRAMA_KNEEL_X + 26, BALAIRUNG_FLOOR_Y, 0, 0, 0);
    this.vfx.actorOverrides = [
      ...this.guestActors,
      this.surniActor,
      this.bramaActor,
      this.asepActor
    ];
  }

  private updateEndingDBetrayal(dt: number): void {
    this.phaseTimer += dt;
    const t = this.phaseTimer;
    const p = Math.min(1, t / ENDING_D_BETRAYAL_TIME);

    this.animateGuests(true);

    if (t < 1.2) {
      this.bramaActor.x = FINAL_BRAMA_KNEEL_X;
      this.bramaActor.facing = 'left';
      this.bramaActor.darkAura = false;
      this.bramaActor.anim = { sheet: 'brama_wedding_kneel_stagger', frame: 5, frameWidth: 80, frameHeight: 64 };

      this.asepActor.x = FINAL_ASEP_X;
      this.asepActor.facing = 'right';
      this.asepActor.anim = {
        sheet: 'asep_wedding_guard',
        frame: Math.floor(this.elapsed * 6) % 8,
        frameWidth: 64,
        frameHeight: 64
      };

      this.surniActor.x = SURNI_CLIMAX_X;
      this.surniActor.facing = 'left';
      this.surniActor.anim = {
        sheet: 'surni_wedding_idle',
        frame: Math.floor(this.elapsed * 6) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    } else if (t < 3.0) {
      if (t - dt < 1.2) {
        this.camera.pulseZoom(1.05, 1.2);
      }
      const runP = (t - 1.2) / 1.8;
      const ease = this.easeInOutSine(runP);
      this.asepActor.x = FINAL_ASEP_X + (532 - FINAL_ASEP_X) * ease;
      this.asepActor.facing = 'right';
      this.applyCutsceneRun(this.asepActor, dt, 10, 0.08, '#e2d7c5', 'unarmed');
      this.asepActor.anim = {
        sheet: 'asep_wedding_run_lower',
        frame: Math.floor((t - 1.2) * 11) % 8,
        frameWidth: 64,
        frameHeight: 64
      };

      this.surniActor.x = SURNI_CLIMAX_X + (556 - SURNI_CLIMAX_X) * ease;
      this.surniActor.facing = 'left';
      this.surniActor.anim = {
        sheet: 'surni_wedding_run',
        frame: Math.floor((t - 1.2) * 11) % 8,
        frameWidth: 64,
        frameHeight: 64
      };

      this.bramaActor.x = FINAL_BRAMA_KNEEL_X;
      this.bramaActor.darkAura = false;
      const turnStart = 2.28;
      const turnEnd = 2.70;
      if (t < turnStart) {
        this.bramaActor.facing = 'left';
        this.bramaActor.anim = { sheet: 'brama_wedding_kneel_stagger', frame: 5, frameWidth: 80, frameHeight: 64 };
      } else if (t < turnEnd) {
        const turnP = (t - turnStart) / (turnEnd - turnStart);
        this.bramaActor.facing = turnP >= 0.5 ? 'right' : 'left';
        this.bramaActor.anim = {
          sheet: 'brama_wedding_kneel_turn',
          frame: Math.min(3, Math.floor(turnP * 4)),
          frameWidth: 80,
          frameHeight: 64
        };
        if (!this.endingDBramaTurnAccentDone) {
          this.endingDBramaTurnAccentDone = true;
          this.camera.pulseZoom(1.03, 0.25);
          this.vfx.speedlinesAlpha = Math.max(this.vfx.speedlinesAlpha, 0.18);
          this.spawnDust(this.bramaActor.x, 224, this.bramaActor.facing === 'right' ? 1 : -1, 6, '#d4c9b8');
        }
      } else {
        this.bramaActor.facing = 'right';
        this.bramaActor.anim = { sheet: 'brama_wedding_kneel_stagger', frame: 5, frameWidth: 80, frameHeight: 64 };
      }
    } else if (t < 3.8) {
      if (!this.endingDBetrayalWarningShown) {
        this.endingDBetrayalWarningShown = true;
        this.vfx.props = this.vfx.props.filter((pr) => pr.kind !== 'brama_sword');
        this.audio.playSwordPickup();
        this.showEndingDSubtitleMode();
        this.setEndingASubtitle('Putri Surni', 'ASEP, MENGHINDAR!!');
        this.pushText(this.surniActor.x, 152, 'ASEP, MENGHINDAR!!', '#ff8a94', 10);
        this.audio.playTextBlip('surni');
        this.camera.pulseZoom(1.12, 0.8);
        this.audio.playHeartbeat();
        this.vfx.criticalPulse = 0.6;
      }

      const warningBuild = Math.min(1, Math.max(0, (t - 3.0) / 0.35));
      if (t < 3.35) {
        this.vfx.speedlinesAlpha = 0.3 + 0.3 * warningBuild;
        this.vfx.criticalPulse = 0.6;
      } else {
        this.vfx.speedlinesAlpha = 0;
        this.vfx.criticalPulse = Math.max(0.3, 0.6 - (t - 3.35) * 1.2);
      }

      this.asepActor.x = 532;
      this.asepActor.yOffset = 0;
      this.asepActor.facing = 'right';
      if (!this.endingDShockFlashDone && t >= 3.06) {
        this.endingDShockFlashDone = true;
        this.vfx.sakugaInvertFrames = 2;
        this.vfx.impactFlashFrames = 1;
        this.vfx.impactFlashColor = '#fff7e0';
        this.triggerRgbSplit(140);
      }
      const shockP = Math.min(1, (t - 3.0) / 0.45);
      this.asepActor.anim = {
        sheet: 'asep_wedding_turn_shock',
        frame: Math.min(3, Math.floor(shockP * 4)),
        frameWidth: 64,
        frameHeight: 64
      };

      const screamP = Math.min(1, (t - 3.0) / 0.7);
      this.surniActor.x = 556;
      this.surniActor.yOffset = 0;
      this.surniActor.facing = 'left';
      this.surniActor.anim = {
        sheet: 'surni_wedding_scream',
        frame: Math.min(5, Math.floor(screamP * 6)),
        frameWidth: 64,
        frameHeight: 64
      };

      this.bramaActor.facing = 'right';
      this.bramaActor.darkAura = false;
      const ambushP = Math.min(1, (t - 3.0) / 0.8);
      const lungeEase = this.easeOutCubic(Math.max(0, (t - 3.5) / 0.3));
      this.bramaActor.x = FINAL_BRAMA_KNEEL_X + (514 - FINAL_BRAMA_KNEEL_X) * lungeEase;
      this.bramaActor.anim = {
        sheet: 'brama_wedding_ambush',
        frame: Math.min(7, Math.floor(ambushP * 8)),
        frameWidth: 80,
        frameHeight: 64
      };
    } else {
      if (!this.endingDBetrayalImpacted) {
        this.endingDBetrayalImpacted = true;
        this.audio.playBramaCleave(true);
        this.audio.playBladeHit(true);
        this.vfx.impactFlashFrames = 2;
        this.vfx.impactFlashColor = '#ff2b40';
        this.vfx.flashAlpha = 0.72;
        this.vfx.flashColor = '#ff2b40';
        this.vfx.speedlinesAlpha = 0;
        this.spawnSparks(this.asepActor.x - 4, 194, '#ff2b40', 32);
        this.spawnArcSlash(this.asepActor.x - 2, 194, 34, 22, -1.2, 0.9, '#ff2b40', '#ffffff', 7, 1, 0.28);
        // The lowered golok slips from Asep's grip and clatters across the marble
        this.audio.playWeaponDrop();
        this.spawnProp('asep_golok', this.asepActor.x - 14, 200, -46, -118, -12);
        this.camera.shake(7, 0.45);
        this.camera.pulseZoom(1.2, 0.5);
        this.triggerRgbSplit(240);
        this.vfx.criticalPulse = 0.9;
        this.hitStopTimer = 0.25;
      }

      const fallP = Math.min(1, (t - 3.8) / 1.0);
      this.asepActor.x = 532 + 6 * fallP;
      this.asepActor.yOffset = 0;
      this.asepActor.facing = 'right';
      this.asepActor.anim = {
        sheet: 'asep_wedding_death',
        frame: Math.min(7, Math.floor(fallP * 8)),
        frameWidth: 64,
        frameHeight: 64
      };
      this.bramaActor.x = 514;
      this.bramaActor.facing = 'right';
      this.bramaActor.darkAura = false;
      this.bramaActor.anim = {
        sheet: 'brama_wedding_ambush',
        frame: 7,
        frameWidth: 80,
        frameHeight: 64
      };
      this.surniActor.x = 556;
      this.surniActor.facing = 'left';
      this.surniActor.anim = {
        sheet: 'surni_wedding_kneel_cry',
        frame: Math.min(6, Math.floor(fallP * 7)),
        frameWidth: 64,
        frameHeight: 64
      };

      if (t >= 4.4) {
        this.setEndingASubtitle(null);
      }
    }

    if (p >= 1) {
      this.startEndingDStompCg();
    }
  }

  private startEndingDStompCg(): void {
    this.hideEndingAHugPanel();
    this.phase = 'ending_d_stomp_flash';
    this.phaseTimer = 0;
    this.vfx.speedlinesAlpha = 0;
    this.vfx.criticalPulse = 0;
    this.vfx.flashColor = '#ffffff';
    this.vfx.flashAlpha = 1;
    this.triggerRgbSplit(320);
    this.audio.playHeavyStomp();
  }

  private showEndingDStompCg(): void {
    this.phase = 'ending_d_stomp_cg';
    this.phaseTimer = 0;
    this.vfx.flashAlpha = 0;
    this.showActionCg('ending_d_stomp');
  }

  private advanceFromEndingDStompCg(): void {
    if (this.phase !== 'ending_d_stomp_cg') {
      return;
    }
    this.els.cg.overlay.classList.add('is-dialogue-backdrop');
    // Align the live sprites underneath the translucent stomp CG so the cut is seamless.
    this.asepActor.x = FINAL_ASEP_X + 20;
    this.asepActor.facing = 'right';
    this.asepActor.anim = { sheet: 'asep_wedding_death', frame: 7, frameWidth: 64, frameHeight: 64 };
    this.bramaActor.x = FINAL_ASEP_X + 42;
    this.bramaActor.facing = 'left';
    this.bramaActor.darkAura = false;
    this.bramaActor.anim = { sheet: 'brama_wedding_stomp', frame: 0, frameWidth: 80, frameHeight: 64 };
    this.surniActor.x = FINAL_ASEP_X + 95;
    this.surniActor.facing = 'left';
    this.surniActor.anim = { sheet: 'surni_wedding_kneel_cry', frame: 6, frameWidth: 64, frameHeight: 64 };
    this.phase = 'ending_d_humiliation';
    this.phaseTimer = 0;
    this.dialogue.start(getEndingDHumiliationLines(this.flags), () => {
      this.audio.playWeddingBell();
      this.startEndingDBlackout();
    });
  }

  private startEndingDBlackout(): void {
    this.phase = 'ending_d_blackout';
    this.phaseTimer = 0;
    this.heartbeatTimer = 0;
    this.endingDBlackoutSubStep = 0;
    this.endingDBlackoutSpriteFaded = false;
    this.asepActor.x = FINAL_ASEP_X + 20;
    this.asepActor.facing = 'right';
    this.asepActor.anim = { sheet: 'asep_wedding_death', frame: 7, frameWidth: 64, frameHeight: 64 };
    this.bramaActor.x = FINAL_ASEP_X + 42;
    this.bramaActor.facing = 'left';
    this.bramaActor.darkAura = false;
    this.bramaActor.anim = { sheet: 'brama_wedding_stomp', frame: 0, frameWidth: 80, frameHeight: 64 };
    this.surniActor.x = FINAL_ASEP_X + 95;
    this.surniActor.facing = 'left';
    this.surniActor.anim = { sheet: 'surni_wedding_kneel_cry', frame: 6, frameWidth: 64, frameHeight: 64 };
    this.vfx.actorOverrides = [
      ...this.guestActors,
      this.surniActor,
      this.bramaActor,
      this.asepActor
    ];
    this.showActionCg('ending_d_surni_cry');
    this.els.cg.overlay.classList.add('is-dialogue-backdrop');
    this.showEndingDSubtitleMode();
    this.audio.playBgm('ending_b', {
      playbackRate: 0.86,
      preservesPitch: false,
      fadeInMs: 1800,
      volumeScale: 0.9
    });
  }

  private updateEndingDBlackout(dt: number): void {
    this.phaseTimer += dt;
    const t = this.phaseTimer;
    const p = Math.min(1, t / ENDING_D_BLACKOUT_TIME);

    this.animateGuests(true);
    for (const guest of this.guestActors) {
      guest.alpha = 0.72;
    }
    this.surniActor.anim = {
      sheet: 'surni_wedding_kneel_cry',
      frame: 5 + (Math.floor(this.elapsed * 3.2) % 3),
      frameWidth: 64,
      frameHeight: 64
    };
    this.bramaActor.anim = {
      sheet: 'brama_wedding_stomp',
      frame: Math.floor(this.elapsed * 4.2) % 6,
      frameWidth: 80,
      frameHeight: 64
    };

    if (!this.endingDBlackoutSpriteFaded && t >= 4.25) {
      this.endingDBlackoutSpriteFaded = true;
      this.els.cg.overlay.classList.remove('is-dialogue-backdrop');
      this.els.cg.overlay.classList.add('is-fading-out');
      this.cgFadeOutTimer = 0.9;
      this.cgShown = false;
    }

    this.vfx.flashColor = '#000000';
    this.vfx.flashAlpha = t < 4.3 ? 0.1 : 0.1 + 0.9 * Math.min(1, (t - 4.3) / (ENDING_D_BLACKOUT_TIME - 4.3));
    this.vfx.letterboxAlpha = Math.min(1, p * 1.6);

    this.heartbeatTimer -= dt;
    if (this.heartbeatTimer <= 0) {
      this.heartbeatTimer = 0.9 + p * 0.9;
      this.audio.playHeartbeat();
    }

    if (this.endingDBlackoutSubStep === 0 && t >= 0.3) {
      this.endingDBlackoutSubStep = 1;
      this.setEndingASubtitle('Putri Surni', 'Asep… Asep, bangun… tolong… ASEP!!');
      this.audio.playTextBlip('surni');
    } else if (this.endingDBlackoutSubStep === 1 && t >= 2.2) {
      this.endingDBlackoutSubStep = 2;
      this.setEndingASubtitle(null);
    } else if (this.endingDBlackoutSubStep === 2 && t >= 2.45) {
      this.endingDBlackoutSubStep = 3;
      this.setEndingASubtitle('Panglima Brama', 'Ha… hahaha… HAHAHAHA!');
      this.audio.playTextBlip('brama');
    } else if (this.endingDBlackoutSubStep === 3 && t >= 4.2) {
      this.endingDBlackoutSubStep = 4;
      this.setEndingASubtitle(null);
    } else if (this.endingDBlackoutSubStep === 4 && t >= 4.8) {
      this.endingDBlackoutSubStep = 5;
      this.setEndingASubtitle('Putri Surni', 'Tidak… jangan tinggalkan aku…');
      this.audio.playTextBlip('surni');
    } else if (this.endingDBlackoutSubStep === 5 && t >= 6.8) {
      this.endingDBlackoutSubStep = 6;
      this.setEndingASubtitle(null);
    }

    if (t >= ENDING_D_BLACKOUT_TIME) {
      this.hideEndingAHugPanel();
      this.startEndingDCinematicCrawl();
    }
  }

  private failEndingD(reason: 'qte' | 'duel'): void {
    this.endingDFailReason = reason;
    this.endingDFailDustDone = false;
    this.endingDFailGolokDropped = false;
    this.endingDFailDialogueStarted = false;
    this.phase = 'ending_d_death_wait';
    this.phaseTimer = 0;
    this.setHudVisible(false);
    this.els.duel.root.removeAttribute('data-phase');
    this.callbacks.onDuelActiveChange(false);
    this.audio.stopBgm();
    this.audio.playHeavyImpact();
    this.vfx.flashAlpha = 0.55;
    this.vfx.flashColor = '#ff3b4a';
    this.camera.shake(6, 0.35);
    this.neutralizeAnim();
    for (const g of this.qteGuardActors) {
      g.alert = false;
      g.glint = undefined;
      g.flash = 0;
    }
    this.asepActor.anim = { sheet: 'asep_down', frame: 0, frameWidth: 64, frameHeight: 64 };
  }

  private updateEndingDDeathWait(dt: number): void {
    this.animateGuests(true);
    this.surniActor.anim = {
      sheet: 'surni_wedding_idle',
      frame: Math.floor(this.elapsed * 4.5) % 8,
      frameWidth: 64,
      frameHeight: 64
    };
    this.bramaActor.anim = {
      sheet: this.flags.bramaUnmasked
        ? 'brama_wedding_unmasked_idle'
        : 'brama_wedding_idle',
      frame: Math.floor(this.elapsed * 4.5) % 8,
      frameWidth: 80,
      frameHeight: 64
    };

    if (this.endingDFailDialogueStarted) {
      this.asepActor.anim = { sheet: 'asep_down', frame: 4, frameWidth: 64, frameHeight: 64 };
      return;
    }

    this.phaseTimer += dt;
    const p = Math.min(1, this.phaseTimer / ENDING_D_DEATH_WAIT_TIME);
    const fallEase = this.easeOutCubic(Math.min(1, this.phaseTimer / 0.85));

    if (!this.endingDFailGolokDropped && this.phaseTimer >= 0.14) {
      this.endingDFailGolokDropped = true;
      this.audio.playWeaponDrop();
      this.spawnProp('asep_golok', this.asepActor.x + 4, 204, -36, -110, -10);
    }

    this.asepActor.lean = 0;
    this.asepActor.yOffset = 0;
    this.asepActor.scaleX = 1;
    this.asepActor.scaleY = 1;
    this.asepActor.anim = {
      sheet: 'asep_down',
      frame: Math.min(4, Math.floor(fallEase * 5)),
      frameWidth: 64,
      frameHeight: 64
    };

    if (!this.endingDFailDustDone && fallEase >= 0.55) {
      this.endingDFailDustDone = true;
      this.spawnDust(this.asepActor.x, 224, -1, 7, '#d4c9b8');
      this.camera.shake(2.5, 0.16);
    }

    if (p >= 1) {
      this.endingDFailDialogueStarted = true;
      this.asepActor.anim = { sheet: 'asep_down', frame: 4, frameWidth: 64, frameHeight: 64 };
      this.dialogue.start(getEndingDFailLines(this.endingDFailReason, this.flags), () =>
        this.showEndingDGameOver()
      );
    }
  }

  private showEndingDGameOver(): void {
    this.phase = 'ending_d_gameover';
    const defeatKicker = this.els.duel.defeatPanel.querySelector('.defeat-kicker');
    if (defeatKicker) {
      defeatKicker.textContent = 'ASEP TEWAS';
    }
    const defeatDesc = this.els.duel.defeatPanel.querySelector('.defeat-card p');
    if (defeatDesc) {
      defeatDesc.textContent =
        'Tubuh Asep tergeletak dingin di lantai Balairung. Namun tekadnya belum padam—masih ada kesempatan untuk bangkit dan mengulang langkah ini.';
    }
    const retryDuel = this.endingDFailReason === 'duel' && this.endingDDuelCheckpoint;
    this.els.duel.retryButton.textContent = retryDuel ? '[1] Ulang Duel Pernikahan' : '[1] Ulang Pengawal';
    this.els.duel.acceptButton.hidden = false;
    this.els.duel.acceptButton.textContent = '[2] Kembali ke Judul';
    this.els.duel.defeatPanel.hidden = false;
    this.els.duel.retryButton.focus({ preventScroll: true });
  }

  private retryEndingD(): void {
    if (this.phase !== 'ending_d_gameover') {
      return;
    }
    this.audio.playChoiceConfirm();
    this.resetEndingDState();
    this.vfx.flashColor = '#ffffff';
    this.vfx.flashAlpha = 0.35;

    if (this.endingDFailReason === 'duel' && this.endingDDuelCheckpoint) {
      this.asepActor.x = 380;
      this.bramaActor.x = 520;
      this.bramaActor.pose = 'unmasked';
      this.neutralizeAnim();
      this.beginEndingDDuel();
      return;
    }

    this.flags.bramaUnmasked = false;
    this.endingDDuelCheckpoint = false;
    this.setupActors(300, 515, SURNI_X, false);
    this.vfx.actorOverrides = [
      ...this.guestActors,
      this.surniActor,
      this.bramaActor,
      this.asepActor
    ];
    this.camera.snap(455, 860);
    this.audio.playBgm('battle');
    this.beginEndingDQte();
  }

  private resetEndingDState(): void {
    this.els.duel.defeatPanel.hidden = true;
    this.hitStopTimer = 0;
    this.bannerTimer = 0;
    this.vfx.active = true;
    this.vfx.customScene = 'none';
    this.vfx.flashAlpha = 0;
    this.vfx.impactFlashFrames = 0;
    this.vfx.speedlinesAlpha = 0;
    this.vfx.criticalPulse = 0;
    this.vfx.spotlightAlpha = 0;
    this.vfx.slashes = [];
    this.vfx.sparks = [];
    this.vfx.dusts = [];
    this.vfx.rings = [];
    this.vfx.groundCracks = [];
    this.vfx.afterimages = [];
    this.vfx.props = [];
    this.vfx.texts = [];
    this.qteGuardActors = [];
    this.qteIndex = 0;
    this.qteTimer = 0;
    this.qteArmDelay = 0;
    this.qteMissCount = 0;
    this.qteStaggerTimer = 0;
    this.qteSlowMoTimer = 0;
    this.qteAnimClock = 0;
    this.qteSlashLaunchDustDone = false;
    this.guestCower = 0;
    this.guestsShocked = false;
    this.endingDDuelIndex = 0;
    this.endingDDuelTimer = 0;
    this.endingDDuelArmDelay = 0;
    this.endingDDuelMissCount = 0;
    this.endingDDuelStaggerTimer = 0;
    this.endingDDuelSlowMoTimer = 0;
    this.endingDDuelAnimClock = 0;
    this.endingDDuelSwordDropped = false;
    this.endingDDuelRushFxDone = false;
    this.endingDShockFlashDone = false;
    this.endingDBlackoutSpriteFaded = false;
    this.endingDBetrayalImpacted = false;
    this.endingDBetrayalWarningShown = false;
    this.endingDBramaTurnAccentDone = false;
    this.endingDFailDustDone = false;
    this.endingDFailGolokDropped = false;
    this.endingDFailDialogueStarted = false;
    this.els.duel.root.removeAttribute('data-phase');
    this.els.cg.overlay.classList.remove('is-dialogue-backdrop', 'is-fading-out');
    this.hideEndingAHugPanel();
    this.setEndingASubtitle(null);
    this.clearBuffered();
    this.invalidateHudCache();
  }

  private returnToTitleFromEndingD(): void {
    if (this.transition.isActive) {
      return;
    }
    this.els.duel.defeatPanel.hidden = true;
    this.callbacks.onReturnToTitle?.();
  }

  private startEndingDCinematicCrawl(): void {
    this.phase = 'ending_d_cinematic_crawl';
    this.vfx.customScene = 'none';
    this.vfx.flashColor = '#000000';
    this.vfx.flashAlpha = 1;
    this.els.endingCrawl.overlay.dataset.ending = 'd';
    this.beginCrawlOverlay(ENDING_D_CREATOR_CRAWL);
    this.audio.playBgm('ending_b', {
      playbackRate: 0.86,
      preservesPitch: false,
      fadeInMs: 1200,
      volumeScale: 0.9
    });
    this.audio.playWeddingBell();
    this.callbacks.onCgShown?.('ending_d_stomp');
  }

  private updateEndingDCinematicCrawl(dt: number): void {
    this.vfx.flashColor = '#000000';
    this.vfx.flashAlpha = 1;
    this.advanceCrawlProgress(dt, ENDING_D_CRAWL_DURATION);
    this.updateEndingCrawlLayout();
  }

  private advanceCrawlProgress(dt: number, duration: number): void {
    const targetSpeed = this.crawlSpeedUpKey || this.crawlSpeedUpPointer ? 3.4 : 1;
    this.crawlSpeedMult += (targetSpeed - this.crawlSpeedMult) * (1 - Math.exp(-8 * dt));
    if (!this.crawlDone) {
      this.crawlProgress = Math.min(1, this.crawlProgress + (dt * this.crawlSpeedMult) / duration);
    }
    if (this.crawlProgress >= 1 && !this.crawlDone) {
      this.crawlDone = true;
      this.els.endingCrawl.hint.hidden = true;
      this.els.endingCrawl.continueHint.hidden = false;
    }
  }

  private updateEndingCrawlLayout(): void {
    const { overlay, track } = this.els.endingCrawl;
    const vh = overlay.clientHeight || 270;
    const th = track.scrollHeight || 600;
    const lastBlock = track.lastElementChild as HTMLElement | null;
    const sigHeight = lastBlock?.offsetHeight || 56;
    const startY = vh * 0.96;
    const endY = vh * 0.5 - (th - sigHeight * 0.5);

    // Linear steady reading speed, with gentle ease-out settle in the final 10%
    const t = this.crawlProgress;
    const easedT =
      t <= 0.9 ? t / 0.95 : 0.947368 + (1 - 0.947368) * this.easeOutCubic((t - 0.9) / 0.1);
    const y = startY + (endY - startY) * easedT;
    track.style.transform = `translate3d(0, ${y}px, 0)`;
  }

  private finishEnding(ending: EndingId): void {
    this.reset();
    this.callbacks.onEndingComplete(ending);
  }

  // ------------------------------------------------------------------ vfx helpers

  private pushText(x: number, y: number, text: string, color: string, size: number): void {
    let ty = y;
    for (let tries = 0; tries < 6; tries++) {
      const overlaps = this.vfx.texts.some(
        (t) => Math.abs(t.x - x) < 46 && Math.abs(t.y - ty) < 14
      );
      if (!overlaps) {
        break;
      }
      ty -= 14;
    }
    this.vfx.texts.push({ x, y: ty, text, color, size, life: 0.8, maxLife: 0.8 });
  }

  private spawnSlash(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    width: number
  ): void {
    this.vfx.slashes.push({
      kind: 'line',
      x1,
      y1,
      x2,
      y2,
      color,
      life: 0.24,
      maxLife: 0.24,
      width
    });
  }

  private spawnArcSlash(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    startAngle: number,
    endAngle: number,
    color: string,
    coreColor: string,
    width: number,
    facing: number,
    duration = 0.22
  ): void {
    this.vfx.slashes.push({
      kind: 'arc',
      x1: cx,
      y1: cy,
      x2: cx,
      y2: cy,
      cx,
      cy,
      rx,
      ry,
      startAngle,
      endAngle,
      color,
      coreColor,
      width,
      facing,
      life: duration,
      maxLife: duration
    });
  }

  private spawnDirectionalSparks(
    x: number,
    y: number,
    dir: number,
    color: string,
    count: number
  ): void {
    const baseAngle = dir >= 0 ? -0.15 : Math.PI + 0.15;
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.45;
      const angle = baseAngle + spread;
      const speed = 75 + Math.random() * 170;
      const life = 0.2 + Math.random() * 0.3;
      this.vfx.sparks.push({
        x,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        color: i % 3 === 0 ? '#ffffff' : color,
        size: i % 4 === 0 ? 3 : 2,
        life,
        maxLife: life
      });
    }
  }

  private spawnDust(x: number, y: number, dir: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const life = 0.28 + Math.random() * 0.24;
      this.vfx.dusts.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y - Math.random() * 4,
        vx: dir * (18 + Math.random() * 42) + (Math.random() - 0.5) * 18,
        vy: -12 - Math.random() * 24,
        radius: 2 + Math.random() * 1.5,
        grow: 3.5 + Math.random() * 2.5,
        color,
        life,
        maxLife: life
      });
    }
  }

  private spawnRing(
    x: number,
    y: number,
    radius: number,
    maxRadius: number,
    color: string,
    width: number,
    duration: number
  ): void {
    this.vfx.rings.push({
      x,
      y,
      radius,
      maxRadius,
      color,
      width,
      life: duration,
      maxLife: duration
    });
  }

  private spawnGroundCrack(
    x: number,
    y: number,
    width: number,
    color: string,
    duration: number
  ): void {
    this.vfx.groundCracks.push({
      x,
      y,
      width,
      color,
      life: duration,
      maxLife: duration
    });
  }

  private spawnAfterimage(
    actor: CutsceneActor,
    tint: string,
    alpha: number,
    duration: number
  ): void {
    this.vfx.afterimages.push({
      visual: actor.visual,
      pose: actor.pose ?? 'idle',
      anim: actor.anim ? { ...actor.anim } : undefined,
      x: actor.x,
      yOffset: actor.yOffset ?? 0,
      facing: actor.facing,
      lean: actor.lean ?? 0,
      scaleX: actor.scaleX ?? 1,
      scaleY: actor.scaleY ?? 1,
      tint,
      alpha,
      life: duration,
      maxLife: duration
    });
  }

  private spawnSparks(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 140;
      const life = 0.25 + Math.random() * 0.35;
      this.vfx.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        color: i % 3 === 0 ? '#ffffff' : color,
        size: i % 4 === 0 ? 3 : 2,
        life,
        maxLife: life
      });
    }
  }

  private updateVfx(dt: number): void {
    if (this.vfx.flashAlpha > 0) {
      this.vfx.flashAlpha = Math.max(0, this.vfx.flashAlpha - dt * 2.6);
    }

    for (let i = this.vfx.slashes.length - 1; i >= 0; i--) {
      this.vfx.slashes[i].life -= dt;
      if (this.vfx.slashes[i].life <= 0) {
        this.vfx.slashes.splice(i, 1);
      }
    }

    for (let i = this.vfx.texts.length - 1; i >= 0; i--) {
      const tx = this.vfx.texts[i];
      tx.life -= dt;
      tx.y -= 22 * dt;
      if (tx.life <= 0) {
        this.vfx.texts.splice(i, 1);
      }
    }

    for (let i = this.vfx.sparks.length - 1; i >= 0; i--) {
      const sp = this.vfx.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 240 * dt;
      sp.life -= dt;
      if (sp.life <= 0) {
        this.vfx.sparks.splice(i, 1);
      }
    }

    for (let i = this.vfx.dusts.length - 1; i >= 0; i--) {
      const d = this.vfx.dusts[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= Math.exp(-5 * dt);
      d.vy *= Math.exp(-4 * dt);
      d.life -= dt;
      if (d.life <= 0) {
        this.vfx.dusts.splice(i, 1);
      }
    }

    for (let i = this.vfx.rings.length - 1; i >= 0; i--) {
      this.vfx.rings[i].life -= dt;
      if (this.vfx.rings[i].life <= 0) {
        this.vfx.rings.splice(i, 1);
      }
    }

    for (let i = this.vfx.groundCracks.length - 1; i >= 0; i--) {
      this.vfx.groundCracks[i].life -= dt;
      if (this.vfx.groundCracks[i].life <= 0) {
        this.vfx.groundCracks.splice(i, 1);
      }
    }

    for (let i = this.vfx.afterimages.length - 1; i >= 0; i--) {
      this.vfx.afterimages[i].life -= dt;
      if (this.vfx.afterimages[i].life <= 0) {
        this.vfx.afterimages.splice(i, 1);
      }
    }

    this.updateProps(dt);
  }

  // ------------------------------------------------------------------ cutscene helpers

  private easeInOutSine(t: number): number {
    return -(Math.cos(Math.PI * t) - 1) / 2;
  }

  private easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  private applyCutsceneRun(
    actor: CutsceneActor,
    dt: number,
    cadence: number,
    _leanMag: number,
    dustColor: string,
    asepMode: 'battle' | 'explore' | 'unarmed' | 'sprint_swing' = 'battle'
  ): void {
    const wave = Math.sin(this.elapsed * cadence);
    const stride = Math.abs(wave);
    if (actor.visual === 'asep') {
      actor.pose = 'idle';
      const sheet =
        asepMode === 'explore'
          ? 'asep_explore_walk'
          : asepMode === 'unarmed'
            ? 'asep_unarmed_walk'
            : asepMode === 'sprint_swing'
              ? 'asep_sprint_swing'
              : 'asep_run';
      const frameCount = asepMode === 'sprint_swing' ? 6 : 8;
      actor.anim = {
        sheet,
        frame: Math.floor(this.elapsed * (cadence * 0.72)) % frameCount,
        frameWidth: 64,
        frameHeight: 64
      };
      actor.lean = 0;
      actor.yOffset = -stride * 1.0;
      actor.scaleX = 1;
      actor.scaleY = 1;
    } else if (actor.visual === 'brama') {
      const phase2 = this.flags.bramaUnmasked;
      actor.pose = phase2 ? 'unmasked' : 'idle';
      actor.anim = {
        sheet: phase2 ? 'brama_p2_walk' : 'brama_p1_walk',
        frame: Math.floor(this.elapsed * (cadence * 0.85)) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
      actor.lean = 0;
      actor.yOffset = -stride * 1.0;
      actor.scaleX = 1;
      actor.scaleY = 1;
    } else {
      actor.pose = 'idle';
      actor.anim = {
        sheet: 'surni_run',
        frame: Math.floor(this.elapsed * (cadence * 0.95)) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      actor.lean = 0;
      actor.yOffset = -stride * 1.2;
      actor.scaleX = 1;
      actor.scaleY = 1;
    }

    this.cutsceneDustAccum += dt;
    if (this.cutsceneDustAccum >= 0.16) {
      this.cutsceneDustAccum = 0;
      const dir = actor.facing === 'right' ? 1 : -1;
      this.spawnDust(actor.x - dir * 5, 228, -dir, 1, dustColor);
    }
  }

  private applyDialogueAliveState(): void {
    if (!this.asepActor || !this.bramaActor || !this.surniActor) {
      return;
    }

    for (const actor of [this.asepActor, this.bramaActor, this.surniActor]) {
      actor.yOffset = 0;
      actor.lean = 0;
      actor.scaleX = 1;
      actor.scaleY = 1;
    }

    if (
      this.phase === 'defeat_dialogue' ||
      (this.phase === 'ending_a_balairung' && this.endingAFromDefeat)
    ) {
      this.asepActor.anim = { sheet: 'asep_down', frame: 4, frameWidth: 64, frameHeight: 64 };
    } else if (this.phase === 'ending_a_balairung' || this.phase === 'ending_c_expose_dialogue') {
      this.asepActor.anim = {
        sheet: 'asep_unarmed_idle',
        frame: Math.floor(this.elapsed * 4.2) % 4,
        frameWidth: 64,
        frameHeight: 64
      };
    } else if (this.flags?.endingDRoute) {
      this.asepActor.anim = {
        sheet: 'asep_wedding_guard',
        frame: Math.floor(this.elapsed * 7.2) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    } else {
      const asepRate =
        this.phase === 'final_choice_dialogue' || this.phase === 'ending_b_clash_dialogue'
          ? 8.5
          : 7.2;
      this.asepActor.anim = {
        sheet: 'asep_idle_battle',
        frame: Math.floor(this.elapsed * asepRate) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    }

    this.surniActor.anim = {
      sheet: this.flags?.endingDRoute ? 'surni_wedding_idle' : 'surni_idle_battle',
      frame: Math.floor(this.elapsed * 7.2) % 8,
      frameWidth: 64,
      frameHeight: 64
    };

    if (this.phase === 'unmask_dialogue') {
      this.bramaActor.darkAura = true;
      this.bramaActor.anim = {
        sheet: 'brama_p2_idle',
        frame: Math.floor(this.elapsed * 8.2) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
    } else if (
      this.phase === 'final_choice_dialogue' ||
      this.phase === 'ending_b_clash_dialogue' ||
      (this.phase === 'ending_a_balairung' && !this.endingAFromDefeat) ||
      this.phase === 'ending_c_expose_dialogue'
    ) {
      this.bramaActor.darkAura = false;
      this.bramaActor.anim = { sheet: 'brama_p2_down', frame: 4, frameWidth: 80, frameHeight: 64 };
    } else if (this.flags?.endingDRoute) {
      this.bramaActor.darkAura = false;
      this.bramaActor.anim = {
        sheet: this.flags.bramaUnmasked
          ? 'brama_wedding_unmasked_idle'
          : 'brama_wedding_idle',
        frame: Math.floor(this.elapsed * 7.2) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
    } else {
      this.bramaActor.darkAura = this.flags.bramaUnmasked;
      this.bramaActor.anim = {
        sheet: this.flags.bramaUnmasked ? 'brama_p2_idle' : 'brama_p1_idle',
        frame: Math.floor(this.elapsed * 7.2) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
    }

    if (this.phase === 'ending_c_expose_dialogue' && this.guardLeftActor && this.guardRightActor) {
      this.guardLeftActor.anim = {
        sheet: 'penjaga_idle',
        frame: Math.floor(this.elapsed * 5.2) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
      this.guardRightActor.anim = {
        sheet: 'pengawal_elit_idle',
        frame: Math.floor(this.elapsed * 5.2) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
    }
    if (this.flags?.endingDRoute && this.guestActors.length > 0 && this.phase === 'unmask_dialogue') {
      this.animateGuests(true);
    }
  }

  private updateLetterbox(dt: number): void {
    const showLetterbox =
      this.phase === 'approach' ||
      this.phase === 'draw_sword' ||
      this.phase === 'intro_dialogue' ||
      this.phase === 'cutin_ult' ||
      this.phase === 'cutin_boss_ult' ||
      this.phase === 'cutin_helm' ||
      this.phase === 'unmask_act' ||
      this.phase === 'unmask_dialogue' ||
      this.phase === 'skirmish_victory_collapse' ||
      this.phase === 'skirmish_victory_dialogue' ||
      this.phase === 'climax' ||
      this.phase === 'final_choice_dialogue' ||
      this.phase === 'defeat_wait' ||
      this.phase === 'defeat_dialogue' ||
      this.phase === 'ending_a_balairung' ||
      this.phase === 'ending_a_depart' ||
      this.phase === 'ending_b_clash_dialogue' ||
      this.phase === 'ending_b_strike' ||
      this.phase === 'ending_b_collapse' ||
      this.phase === 'ending_b_kneel' ||
      this.phase === 'ending_b_surni_dialogue' ||
      this.phase === 'ending_b_brama_wake' ||
      this.phase === 'ending_b_asep_counter' ||
      this.phase === 'ending_b_phase3_dialogue' ||
      this.phase === 'ending_b_finisher_prompt' ||
      this.phase === 'ending_b_mutual_kill' ||
      this.phase === 'ending_c_expose_dialogue' ||
      this.phase === 'ending_c_arrest' ||
      this.phase === 'ending_c_arrest_cg' ||
      this.phase === 'ending_c_relief' ||
      this.phase === 'ending_c_scuba_dance' ||
      this.phase === 'ending_c_dawn_romance' ||
      this.phase === 'ending_d_breach' ||
      this.phase === 'ending_d_intro_dialogue' ||
      this.phase === 'ending_d_qte' ||
      this.phase === 'ending_d_qte_slash' ||
      this.phase === 'ending_d_qte_dialogue' ||
      this.phase === 'ending_d_duel_intro' ||
      this.phase === 'ending_d_duel' ||
      this.phase === 'ending_d_duel_action' ||
      this.phase === 'ending_d_duel_helm_cutin' ||
      this.phase === 'ending_d_duel_finisher_pause' ||
      this.phase === 'ending_d_betrayal' ||
      this.phase === 'ending_d_stomp_flash' ||
      this.phase === 'ending_d_blackout' ||
      this.phase === 'ending_d_death_wait';
    const endingDDuelPhase =
      this.flags?.endingDRoute &&
      (this.phase === 'fight' || this.phase === 'fight_banner');
    const target = showLetterbox ? 1 : endingDDuelPhase ? 0.55 : 0;
    const rate = showLetterbox || endingDDuelPhase ? 7.5 : 9;
    this.vfx.letterboxAlpha += (target - this.vfx.letterboxAlpha) * (1 - Math.exp(-rate * dt));
    if (Math.abs(target - this.vfx.letterboxAlpha) < 0.01) {
      this.vfx.letterboxAlpha = target;
    }
  }

  private spawnProp(
    kind: DroppedPropKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    vRot: number
  ): void {
    this.vfx.props.push({
      kind,
      x,
      y,
      vx,
      vy,
      rotation: 0,
      vRot,
      bounced: false,
      groundY: BALAIRUNG_FLOOR_Y + this.floorYOffset
    });
  }

  private updateProps(dt: number): void {
    for (const prop of this.vfx.props) {
      if (prop.y < prop.groundY || prop.vy !== 0 || Math.abs(prop.vx) > 2) {
        prop.vy += 420 * dt;
        prop.x += prop.vx * dt;
        prop.y += prop.vy * dt;
        prop.rotation += prop.vRot * dt;

        if (prop.y >= prop.groundY) {
          prop.y = prop.groundY;
          if (!prop.bounced && Math.abs(prop.vy) > 45) {
            prop.bounced = true;
            prop.vy *= -0.35;
            prop.vx *= 0.55;
            prop.vRot *= 0.4;
          } else {
            prop.vy = 0;
            prop.vx *= 0.72;
            prop.vRot = 0;
            prop.rotation = Math.round(prop.rotation / Math.PI) * Math.PI;
            if (Math.abs(prop.vx) < 2) {
              prop.vx = 0;
            }
          }
        }
      }
    }
  }
}
