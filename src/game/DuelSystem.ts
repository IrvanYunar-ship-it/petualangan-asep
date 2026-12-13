/**
 * Pure real-time duel logic (Asep vs Raphael). No DOM / canvas access here:
 * BattleController feeds input, reads state for rendering and reacts to events.
 */

export const ARENA_MIN_X = 110;
export const ARENA_MAX_X = 590;

export const ASEP_MAX_HP = 220;
/** Total Raphael pool shared by Phase 1 and Phase 2. */
export const RAPHAEL_MAX_HP = 420;
export const RAPHAEL_P3_MAX_HP = 250;
export const ELITE_GUARD_MAX_HP = 140;
export const RESOLVE_MAX = 100;
/** Phase 1 ends when the shared pool reaches this value (420 -> 240 = 180 effective). */
export const RAPHAEL_PHASE_BREAK_HP = 240;
/** Phase 2 ends here (240 -> 20 = 220 effective). */
export const RAPHAEL_CRITICAL_HP = 20;
/** Raphael's own ultimate (Eclipse) unlocks from mid Phase 2 onwards. */
export const RAPHAEL_ULT_UNLOCK_HP = 130;

export const PARRY_ACTIVE = 0.24;
const PARRY_TOTAL = 0.5;
export const RIPOSTE_TIME = 0.3;
const RIPOSTE_HIT_AT = 0.06;
export const DASH_TIME = 0.17;
const DASH_SPEED = 380;
const DASH_COOLDOWN = 0.6;
const ASEP_SPEED = 92;
export const SPECIAL_TIME = 1.38;
export const TEKAD_BUFF_DURATION = 6.0;
const SPECIAL_DASH_END = 0.2;
const SPECIAL_HIT_TIMES = [0.22, 0.34, 0.46, 0.58, 0.7] as const;
const SPECIAL_FINISHER_AT = 1.02;

/** Natural input: Dash -> immediately Tebas triggers Kilat Golok within this window. */
const DASH_ATTACK_WINDOW = 0.35;
/** Natural input: holding Tebas this long charges the Gelombang Tekanan Angin release. */
const TEBAS_CHARGE_TIME = 0.38;

export const SKILL1_CD = 4.0;
export const SKILL1_TIME = 0.56;
const SKILL1_DASH_END = 0.24;
const SKILL1_DELAYED_AT = 0.36;

export const SKILL2_CD = 5.0;
export const SKILL2_TIME = 0.44;
const SKILL2_FIRE_AT = 0.16;

export const ULT_CD = 22.0;
export const ULT_TIME = 1.68;
const ULT_BLINK_END = 0.22;
const ULT_HIT_TIMES = [0.28, 0.44, 0.6, 0.76, 0.92] as const;
const ULT_FINISHER_AT = 1.24;

export interface ComboStep {
  windup: number;
  active: number;
  recover: number;
  range: number;
  damage: number;
  lunge: number;
  knockback: number;
}

export const COMBO: readonly ComboStep[] = [
  { windup: 0.07, active: 0.09, recover: 0.16, range: 38, damage: 5, lunge: 10, knockback: 30 },
  { windup: 0.07, active: 0.09, recover: 0.16, range: 38, damage: 5, lunge: 10, knockback: 30 },
  { windup: 0.12, active: 0.12, recover: 0.34, range: 48, damage: 11, lunge: 18, knockback: 110 }
];

/** Phase 3 (Ending B) "Amarah Duka" 4-hit wild combo: two quick cuts, an upward rip, then a heavy slam. */
export const P3_COMBO: readonly ComboStep[] = [
  { windup: 0.05, active: 0.08, recover: 0.12, range: 40, damage: 6, lunge: 12, knockback: 34 },
  { windup: 0.05, active: 0.08, recover: 0.12, range: 40, damage: 6, lunge: 12, knockback: 34 },
  { windup: 0.09, active: 0.11, recover: 0.2, range: 46, damage: 10, lunge: 16, knockback: 82 },
  { windup: 0.16, active: 0.14, recover: 0.36, range: 52, damage: 20, lunge: 22, knockback: 200 }
];

/** Window (seconds) after a Phase 3 riposte / Kilat hit to chain the follow-up cross-slash. */
const FOLLOWUP_WINDOW = 0.35;
const FOLLOWUP_TIME = 0.52;
const FOLLOWUP_HIT_TIMES = [0.1, 0.26] as const;

export interface DuelInput {
  move: number;
  attack: boolean;
  attackHeld: boolean;
  attackReleased: boolean;
  parry: boolean;
  dash: boolean;
  ult: boolean;
}

export type AsepState =
  | 'idle'
  | 'attack'
  | 'parry'
  | 'riposte'
  | 'dash'
  | 'hurt'
  | 'special'
  | 'skill1'
  | 'skill2'
  | 'charge'
  | 'ult'
  | 'followup'
  | 'down';
export type RaphaelState = 'idle' | 'windup' | 'strike' | 'recover' | 'stagger' | 'hurt';
export type RaphaelAttackKind =
  | 'elite_thrust'
  | 'p1_cleave'
  | 'p2_combo1'
  | 'p2_combo2'
  | 'p2_slam'
  | 'p2_lunge'
  | 'p2_crescent'
  | 'p2_eruption'
  | 'p3_leap'
  | 'p3_drag'
  | 'p3_frenzy'
  | 'p3_desperation'
  | 'p3_eclipse';

export interface DuelProjectile {
  id: number;
  owner: 'asep' | 'raphael';
  kind: 'asep_wave' | 'raphael_crescent' | 'raphael_dark_wave';
  x: number;
  y: number;
  vx: number;
  dir: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
}

export interface DuelHazard {
  id: number;
  kind: 'dark_pillar' | 'eclipse_shockwave';
  x: number;
  radius: number;
  telegraph: number;
  maxTelegraph: number;
  active: number;
  damage: number;
  hitDone: boolean;
}

export type DuelFlowEvent =
  | 'phase_break'
  | 'climax'
  | 'asep_down'
  | 'phase3_finisher_prompt'
  | 'skirmish_victory';

export type DuelFx =
  | { type: 'swing'; step: number; x: number; dir: number; hit: boolean }
  | { type: 'riposte'; x: number; dir: number }
  | { type: 'special_dash'; fromX: number; toX: number; dir: number; armorBreak: boolean }
  | { type: 'special_hit'; hitNum: number; x: number; dir: number; damage: number }
  | { type: 'special_finisher'; x: number; hitX: number; dir: number; damage: number }
  | { type: 'tekad_buff_start'; x: number }
  | { type: 'hit_raphael'; x: number; damage: number; heavy: boolean; dir: number }
  | { type: 'hit_asep'; x: number; damage: number; dir: number }
  | { type: 'asep_critical_1hp'; x: number }
  | { type: 'parry'; x: number; dir: number }
  | { type: 'evade'; x: number; dir: number }
  | { type: 'dash'; x: number; dir: number }
  | { type: 'windup'; lunge: boolean; leap?: boolean; kind: RaphaelAttackKind }
  | { type: 'strike'; x: number; dir: number; kind: RaphaelAttackKind }
  | { type: 'resolve_ready' }
  | { type: 'skill1_dash'; fromX: number; toX: number; dir: number }
  | { type: 'skill1_slash'; x: number; dir: number; hit: boolean; damage: number }
  | { type: 'skill2_wave'; x: number; dir: number }
  | { type: 'followup_start'; source: 'riposte' | 'skill1'; fromX: number; toX: number; dir: number }
  | { type: 'followup_hit'; hitNum: number; x: number; dir: number; damage: number }
  | { type: 'ult_start'; fromX: number; toX: number; dir: number; armorBreak: boolean }
  | { type: 'ult_hit'; hitNum: number; x: number; dir: number; damage: number }
  | { type: 'ult_finisher'; x: number; hitX: number; dir: number; damage: number }
  | { type: 'ult_clash'; x: number; dir: number; asepX: number; raphaelX: number }
  | { type: 'projectile_parry'; x: number; dir: number }
  | { type: 'raphael_crescent'; x: number; dir: number }
  | { type: 'raphael_eruption'; x: number; pillarXs: number[] }
  | { type: 'raphael_eclipse_start'; x: number }
  | { type: 'raphael_eclipse_slash'; hitNum: number; x: number; dir: number }
  | { type: 'raphael_eclipse_slam'; x: number }
  | { type: 'raphael_desperation_start'; x: number }
  | { type: 'raphael_desperation_slash'; hitNum: number; x: number; dir: number }
  | { type: 'raphael_dark_wave'; x: number; dir: number };

export interface AsepFighter {
  x: number;
  facing: number;
  hp: number;
  resolve: number;
  state: AsepState;
  t: number;
  step: number;
  buffered: boolean;
  hitDone: boolean;
  moving: boolean;
  kbVx: number;
  dashDir: number;
  dashCd: number;
  invuln: number;
  evadeCounted: boolean;
  /** Remaining duration (seconds) of the Tekad Membara empowered buff. */
  buffTimer: number;
  /** Internal tracking for the Amarah Pengawal 5-hit rush + finisher. */
  specialStartX: number;
  specialTargetX: number;
  specialHitsDone: number;
  specialFinisherDone: boolean;
  skill1Cd: number;
  skill2Cd: number;
  ultCd: number;
  /** Seconds the TEBAS input has been held (natural Charge-Release). */
  attackHold: number;
  /** Remaining window (seconds) to chain a Dash into Kilat Golok. */
  dashAttackWindow: number;
  skillStartX: number;
  skillTargetX: number;
  skillHitsDone: number;
  skillFinisherDone: boolean;
  /** True once the rage-art opening slash has physically connected with Raphael. */
  ultConfirmed: boolean;
  /** True once the opening lunge has resolved its hit-confirm / clash check. */
  ultClashResolved: boolean;
  /** Alternating cross-up side (-1 / +1) relative to Raphael during the ult flurry. */
  ultCrossSide: number;
  /** Remaining window (seconds) to chain a Phase 3 follow-up cross-slash. */
  followupWindow: number;
  /** Which Phase 3 move opened the follow-up window. */
  followupSource: 'riposte' | 'skill1';
  /** Number of hits already resolved by the Phase 3 follow-up cross-slash. */
  followupHitsDone: number;
}

export interface RaphaelFighter {
  x: number;
  facing: number;
  hp: number;
  state: RaphaelState;
  t: number;
  thinkTimer: number;
  kbVx: number;
  hitIndex: number;
  comboLen: number;
  lunge: boolean;
  leap: boolean;
  drag: boolean;
  frenzy: boolean;
  /** True once Raphael has dropped to <= 50% HP in Ending B Phase 3 (desperation). */
  desperation: boolean;
  skillKind: 'none' | 'p2_crescent' | 'p2_eruption' | 'p3_eclipse' | 'p3_desperation';
  crescentCd: number;
  eruptionCd: number;
  eclipseCd: number;
  eclipseHitsDone: number;
  hitDone: boolean;
  staggerDur: number;
  hurtDur: number;
  moving: boolean;
}

export interface DuelResetOptions {
  phase: 1 | 2 | 3;
  mode?: 'boss' | 'skirmish';
  arenaMinX?: number;
  arenaMaxX?: number;
  asepX: number;
  raphaelX: number;
  raphaelHp: number;
  resolve: number;
  /** Multiplier applied to Asep's direct damage. Defaults to 1 (no change to existing endings). */
  asepDamageMult?: number;
}

export class DuelSystem {
  public readonly asep: AsepFighter = DuelSystem.makeAsep(0);
  public readonly raphael: RaphaelFighter = DuelSystem.makeRaphael(0);
  public phase: 1 | 2 | 3 = 1;
  public mode: 'boss' | 'skirmish' = 'boss';
  public arenaMinX = ARENA_MIN_X;
  public arenaMaxX = ARENA_MAX_X;
  public time = 0;
  public pending: DuelFlowEvent | null = null;
  public projectiles: DuelProjectile[] = [];
  public hazards: DuelHazard[] = [];

  private nextEntityId = 1;
  private locked = false;
  private asepDamageMult = 1;
  private readonly emit: (fx: DuelFx) => void;

  constructor(emit: (fx: DuelFx) => void) {
    this.emit = emit;
  }

  private static makeAsep(x: number): AsepFighter {
    return {
      x,
      facing: 1,
      hp: ASEP_MAX_HP,
      resolve: 0,
      state: 'idle',
      t: 0,
      step: 0,
      buffered: false,
      hitDone: false,
      moving: false,
      kbVx: 0,
      dashDir: 1,
      dashCd: 0,
      invuln: 0,
      evadeCounted: false,
      buffTimer: 0,
      specialStartX: x,
      specialTargetX: x,
      specialHitsDone: 0,
      specialFinisherDone: false,
      skill1Cd: 0,
      skill2Cd: 0,
      ultCd: 0,
      attackHold: 0,
      dashAttackWindow: 0,
      skillStartX: x,
      skillTargetX: x,
      skillHitsDone: 0,
      skillFinisherDone: false,
      ultConfirmed: false,
      ultClashResolved: false,
      ultCrossSide: -1,
      followupWindow: 0,
      followupSource: 'riposte',
      followupHitsDone: 0
    };
  }

  private static makeRaphael(x: number): RaphaelFighter {
    return {
      x,
      facing: -1,
      hp: RAPHAEL_MAX_HP,
      state: 'idle',
      t: 0,
      thinkTimer: 0.9,
      kbVx: 0,
      hitIndex: 0,
      comboLen: 1,
      lunge: false,
      leap: false,
      drag: false,
      frenzy: false,
      desperation: false,
      skillKind: 'none',
      crescentCd: 2.5,
      eruptionCd: 4.0,
      eclipseCd: 6.5,
      eclipseHitsDone: 0,
      hitDone: false,
      staggerDur: 0,
      hurtDur: 0.16,
      moving: false
    };
  }

  public reset(opts: DuelResetOptions): void {
    this.mode = opts.mode ?? 'boss';
    this.arenaMinX = opts.arenaMinX ?? ARENA_MIN_X;
    this.arenaMaxX = opts.arenaMaxX ?? ARENA_MAX_X;
    Object.assign(this.asep, DuelSystem.makeAsep(opts.asepX));
    Object.assign(this.raphael, DuelSystem.makeRaphael(opts.raphaelX));
    this.asep.resolve = opts.resolve;
    this.raphael.hp = opts.raphaelHp;
    this.asepDamageMult = opts.asepDamageMult ?? 1;
    this.phase = opts.phase;
    this.pending = null;
    this.projectiles = [];
    this.hazards = [];
    this.locked = false;
    this.time = 0;
    this.raphael.thinkTimer =
      this.mode === 'skirmish' ? 0.75 : opts.phase === 1 ? 1.1 : opts.phase === 2 ? 0.6 : 0.45;
  }

  /** Called by the controller once a flow event (phase break etc.) has been handled. */
  public resumeAfterEvent(): void {
    this.pending = null;
    this.locked = false;
  }

  public beginPhase2(): void {
    this.phase = 2;
    this.projectiles = [];
    this.hazards = [];
    this.raphael.state = 'idle';
    this.raphael.t = 0;
    this.raphael.thinkTimer = 0.7;
    this.raphael.kbVx = 0;
    this.raphael.skillKind = 'none';
    this.raphael.crescentCd = 2.0;
    this.raphael.eruptionCd = 3.5;
    this.raphael.eclipseCd = 7.0;
    this.asep.state = 'idle';
    this.asep.invuln = 0.8;
    // Second Wind: recover a light chunk of HP between phases.
    this.asep.hp = Math.min(
      ASEP_MAX_HP,
      this.asep.hp + Math.round(ASEP_MAX_HP * 0.3)
    );
    this.asep.resolve = Math.max(this.asep.resolve, 35);
    this.resumeAfterEvent();
  }

  public beginPhase3(asepX: number, raphaelX: number): void {
    this.phase = 3;
    this.projectiles = [];
    this.hazards = [];
    this.asep.x = this.clampArenaX(asepX);
    // Second Wind: entering Phase 3 restores at least 65% of Asep's max HP.
    this.asep.hp = Math.min(
      ASEP_MAX_HP,
      Math.max(this.asep.hp, Math.round(ASEP_MAX_HP * 0.65))
    );
    this.asep.resolve = 45;
    this.asep.buffTimer = 0;
    this.asep.state = 'idle';
    this.asep.t = 0;
    this.asep.kbVx = 0;
    this.asep.invuln = 0.8;
    this.asep.facing = raphaelX >= asepX ? 1 : -1;

    this.raphael.x = this.clampArenaX(raphaelX);
    this.raphael.hp = RAPHAEL_P3_MAX_HP;
    this.raphael.state = 'idle';
    this.raphael.t = 0;
    this.raphael.thinkTimer = 0.45;
    this.raphael.kbVx = 0;
    this.raphael.lunge = false;
    this.raphael.leap = false;
    this.raphael.drag = false;
    this.raphael.frenzy = false;
    this.raphael.desperation = false;
    this.raphael.skillKind = 'none';
    this.raphael.crescentCd = 2.2;
    this.raphael.eruptionCd = 3.2;
    this.raphael.eclipseCd = 4.5;
    this.raphael.facing = asepX >= raphaelX ? 1 : -1;

    this.resumeAfterEvent();
  }

  public get resolveReady(): boolean {
    return this.asep.resolve >= RESOLVE_MAX;
  }

  public canSpecial(): boolean {
    const s = this.asep.state;
    return (
      !this.locked &&
      this.resolveReady &&
      (s === 'idle' || s === 'attack' || s === 'dash' || s === 'parry')
    );
  }

  public canSkill1(): boolean {
    const s = this.asep.state;
    return (
      !this.locked &&
      this.asep.skill1Cd <= 0 &&
      (s === 'idle' || s === 'attack' || s === 'dash' || s === 'parry')
    );
  }

  public canSkill2(): boolean {
    const s = this.asep.state;
    return (
      !this.locked &&
      this.asep.skill2Cd <= 0 &&
      (s === 'idle' || s === 'attack' || s === 'dash' || s === 'parry')
    );
  }

  public canUlt(): boolean {
    const s = this.asep.state;
    return (
      !this.locked &&
      this.resolveReady &&
      (s === 'idle' || s === 'attack' || s === 'dash' || s === 'parry')
    );
  }

  public performUlt(): void {
    const a = this.asep;
    const r = this.raphael;
    const fromX = a.x;
    const dir = fromX <= r.x ? 1 : -1;
    const targetX = this.clampArenaX(r.x - dir * 30);
    const armorBreak = r.state === 'windup' || r.state === 'strike';

    // The merged ULTIMATE is powered by the Tekad meter: spend it to unleash the rage art.
    a.resolve = 0;
    a.ultCd = ULT_CD;
    a.state = 'ult';
    a.t = 0;
    a.invuln = ULT_TIME + 0.45;
    a.facing = dir;
    a.kbVx = 0;
    a.skillStartX = fromX;
    a.skillTargetX = targetX;
    a.skillHitsDone = 0;
    a.skillFinisherDone = false;
    a.ultConfirmed = false;
    a.ultClashResolved = false;
    a.ultCrossSide = -dir;

    // Raphael is NOT auto-staggered from across the arena: the opening slash
    // must physically connect (or CLASH with his greatsword charge) first.
    this.emit({ type: 'ult_start', fromX, toX: targetX, dir, armorBreak });
  }

  /** Detects the steel CLASH between Asep's opening lunge and Raphael's Dragging Greatsword. */
  private tryUltClash(): boolean {
    const a = this.asep;
    const r = this.raphael;
    const inCharge = r.state === 'windup' || r.state === 'strike';
    const eclipseCharge =
      this.mode === 'boss' && r.skillKind === 'p3_eclipse' && inCharge;
    // Phase 3 Drag-Slash (Seret Pedang) and the desperation burst are also
    // clashable with a noticeably wider lock range so the steel lock is easy to read.
    const dragCharge =
      this.mode === 'boss' && this.phase === 3 && (r.drag || r.skillKind === 'p3_desperation') && inCharge;

    if (!eclipseCharge && !dragCharge) {
      return false;
    }

    const clashRange = dragCharge ? 188 : 158;
    if (Math.abs(r.x - a.x) > clashRange) {
      return false;
    }

    const dir = r.x >= a.x ? 1 : -1;
    const midX = (a.x + r.x) / 2;

    // Asep's rage art is broken by the clash: he is flung back but recovers some Tekad.
    a.x = this.clampArenaX(midX - dir * 30);
    a.facing = dir;
    a.kbVx = -dir * 165;
    a.state = 'idle';
    a.t = 0;
    a.invuln = 0.45;
    a.skillHitsDone = 0;
    a.skillFinisherDone = true;
    a.ultConfirmed = false;
    a.resolve = Math.max(a.resolve, 42);

    // Raphael's ultimate is shattered: greatsword charge breaks and he is left wide open.
    r.x = this.clampArenaX(midX + dir * 22);
    r.facing = -dir;
    r.skillKind = 'none';
    r.drag = false;
    r.leap = false;
    r.lunge = false;
    r.frenzy = false;
    r.state = 'stagger';
    r.t = 0;
    r.staggerDur = 1.7;
    r.kbVx = dir * 150;
    r.hitDone = true;
    r.eclipseHitsDone = 0;
    r.eclipseCd = Math.max(r.eclipseCd, 8.0);

    this.emit({ type: 'ult_clash', x: midX, dir, asepX: a.x, raphaelX: r.x });
    return true;
  }

  public performSpecial(): void {
    const a = this.asep;
    const r = this.raphael;
    const fromX = a.x;
    const dir = fromX <= r.x ? 1 : -1;
    const targetX = this.clampArenaX(r.x - dir * 32);
    const armorBreak = r.state === 'windup' || r.state === 'strike';

    a.resolve = 0;
    a.state = 'special';
    a.t = 0;
    a.invuln = SPECIAL_TIME + 0.45;
    a.facing = dir;
    a.kbVx = 0;
    a.specialStartX = fromX;
    a.specialTargetX = targetX;
    a.specialHitsDone = 0;
    a.specialFinisherDone = false;

    // Immediate Armor Break: cancels Raphael's windup/strike & locks him in stagger during the rush.
    r.state = 'stagger';
    r.t = 0;
    r.kbVx = 0;
    r.staggerDur = SPECIAL_TIME + 0.6;
    r.hitDone = true;

    this.emit({ type: 'special_dash', fromX, toX: targetX, dir, armorBreak });
  }

  public update(dt: number, input: DuelInput): void {
    if (this.locked) {
      return;
    }
    this.time += dt;
    this.updateAsep(dt, input);
    if (this.locked) {
      return;
    }
    this.updateRaphael(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.separate();
  }

  // ---------------------------------------------------------------- Asep

  private updateAsep(dt: number, input: DuelInput): void {
    const a = this.asep;
    const r = this.raphael;

    const buffed = a.buffTimer > 0;
    const p3Rage = this.phase === 3;
    const atkTimeMult = (buffed ? 1.22 : 1) * (p3Rage ? 1.14 : 1);
    a.t += a.state === 'attack' ? dt * atkTimeMult : dt;
    a.dashCd = Math.max(0, a.dashCd - dt);
    a.skill1Cd = Math.max(0, a.skill1Cd - dt);
    a.skill2Cd = Math.max(0, a.skill2Cd - dt);
    a.ultCd = Math.max(0, a.ultCd - dt);
    a.invuln = Math.max(0, a.invuln - dt);
    a.buffTimer = Math.max(0, a.buffTimer - dt);
    a.dashAttackWindow = Math.max(0, a.dashAttackWindow - dt);
    a.followupWindow = Math.max(0, a.followupWindow - dt);
    a.attackHold = input.attackHeld ? a.attackHold + dt : 0;
    a.moving = false;

    if (
      a.state !== 'dash' &&
      a.state !== 'down' &&
      a.state !== 'special' &&
      a.state !== 'skill1' &&
      a.state !== 'ult' &&
      a.state !== 'followup'
    ) {
      a.facing = r.x >= a.x ? 1 : -1;
    }

    a.x = this.clampArenaX(a.x + a.kbVx * dt);
    a.kbVx *= Math.exp(-9 * dt);

    // Phase 3 chain window: after a riposte / Kilat hit, a fresh [J] press unleashes
    // the follow-up cross-slash before the boss can fully recover.
    if (
      a.followupWindow > 0 &&
      input.attack &&
      (a.state === 'idle' || a.state === 'riposte' || a.state === 'skill1')
    ) {
      this.startFollowup(a.followupSource);
    }

    switch (a.state) {
      case 'idle': {
        if (input.move !== 0) {
          a.moving = true;
          const speed = ASEP_SPEED * (buffed ? 1.28 : 1) * (p3Rage ? 1.14 : 1);
          a.x = this.clampArenaX(a.x + input.move * speed * dt);
        }
        if (input.attackHeld && a.attackHold >= this.tebasChargeTime() && a.skill2Cd <= 0) {
          this.startCharge();
        } else if (input.attack && a.dashAttackWindow > 0 && a.skill1Cd <= 0) {
          this.startSkill1();
        } else if (input.dash && a.dashCd <= 0) {
          this.startDash(input.move);
        } else if (input.parry) {
          this.startParry();
        } else if (input.attack) {
          this.startAttack(1);
        }
        break;
      }

      case 'attack': {
        const combo = this.comboSteps();
        const s = combo[a.step - 1];
        const activeStart = s.windup;
        const activeEnd = s.windup + s.active;

        // Holding TEBAS charges the Gelombang release instead of auto-chaining combos.
        if (input.attack && !input.attackHeld && a.t >= s.windup) {
          a.buffered = true;
        }

        if (a.t >= activeStart && a.t <= activeEnd) {
          a.x = this.clampArenaX(a.x + a.facing * (s.lunge / s.active) * dt);
          if (!a.hitDone) {
            a.hitDone = true;
            this.resolveAsepSwing(s);
          }
        }

        if (a.t >= activeEnd) {
          if (input.attackHeld && a.attackHold >= this.tebasChargeTime() && a.skill2Cd <= 0) {
            this.startCharge();
            break;
          }
          if (input.attack && a.dashAttackWindow > 0 && a.skill1Cd <= 0) {
            this.startSkill1();
            break;
          }
          if (input.dash && a.dashCd <= 0) {
            this.startDash(input.move);
            break;
          }
          if (input.parry) {
            this.startParry();
            break;
          }
        }

        if (a.t >= activeEnd + s.recover) {
          if (a.buffered && a.step < combo.length) {
            this.startAttack(a.step + 1);
          } else {
            a.state = 'idle';
            a.step = 0;
            a.t = 0;
          }
        }
        break;
      }

      case 'parry': {
        if (a.t >= PARRY_ACTIVE) {
          if (input.dash && a.dashCd <= 0) {
            this.startDash(input.move);
            break;
          }
        }
        if (a.t >= PARRY_TOTAL) {
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'riposte': {
        if (!a.hitDone && a.t >= RIPOSTE_HIT_AT) {
          a.hitDone = true;
          a.x = this.clampArenaX(a.x + a.facing * 14);
          this.emit({ type: 'riposte', x: a.x, dir: a.facing });
          this.damageRaphael(14, 125, true, true, a.facing);
          if (!this.locked) {
            r.state = 'stagger';
            r.t = 0;
            r.staggerDur = this.phase === 1 ? 1.25 : 1.0;
            if (this.phase === 3 && this.mode === 'boss') {
              a.followupWindow = FOLLOWUP_WINDOW;
              a.followupSource = 'riposte';
            }
          }
        }
        if (a.t >= RIPOSTE_TIME) {
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'dash': {
        a.x = this.clampArenaX(a.x + a.dashDir * DASH_SPEED * dt);
        if (input.attack && a.dashAttackWindow > 0 && a.skill1Cd <= 0) {
          this.startSkill1();
          break;
        }
        if (a.t >= DASH_TIME) {
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'hurt': {
        if (a.t >= 0.32) {
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'special': {
        // Stage 1: Blazing dash-in to melee range
        if (a.t <= SPECIAL_DASH_END) {
          const u = Math.min(1, a.t / SPECIAL_DASH_END);
          const eased = 1 - Math.pow(1 - u, 3);
          a.x = this.clampArenaX(a.specialStartX + (a.specialTargetX - a.specialStartX) * eased);
        } else {
          // Stay glued at melee distance during the 5-hit flurry
          if (!a.specialFinisherDone) {
            const desiredX = this.clampArenaX(r.x - a.facing * 30);
            a.x += (desiredX - a.x) * Math.min(1, dt * 18);
          }
        }

        // Stage 2: 5 Rapid Flurry Hits (non-lethal to phase threshold so finisher gets the glory!)
        while (
          a.specialHitsDone < SPECIAL_HIT_TIMES.length &&
          a.t >= SPECIAL_HIT_TIMES[a.specialHitsDone]
        ) {
          a.specialHitsDone += 1;
          const dmg = 4;
          const floorHp =
            this.phase === 1 ? RAPHAEL_PHASE_BREAK_HP + 1 : this.phase === 2 ? RAPHAEL_CRITICAL_HP + 1 : 2;
          const applied = Math.max(0, Math.min(dmg, r.hp - floorHp));
          if (applied > 0) {
            r.hp -= applied;
          }
          r.kbVx = a.facing * 26;
          this.emit({
            type: 'special_hit',
            hitNum: a.specialHitsDone,
            x: r.x,
            dir: a.facing,
            damage: applied > 0 ? applied : dmg
          });
        }

        // Stage 3: Grand Finisher Cleave + Tekad Membara 6s Buff!
        if (!a.specialFinisherDone && a.t >= SPECIAL_FINISHER_AT) {
          a.specialFinisherDone = true;
          a.x = this.clampArenaX(a.x + a.facing * 12);
          const finisherDmg = 16;
          this.emit({
            type: 'special_finisher',
            x: a.x,
            hitX: r.x,
            dir: a.facing,
            damage: finisherDmg
          });
          this.damageRaphael(finisherDmg, 215, true, true, a.facing);
          if (!this.locked) {
            r.state = 'stagger';
            r.t = 0;
            r.staggerDur = 1.45;
          }
          a.buffTimer = TEKAD_BUFF_DURATION;
          this.emit({ type: 'tekad_buff_start', x: a.x });
        }

        if (a.t >= SPECIAL_TIME) {
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'skill1': {
        // Kilat Golok: fast iaido dash-through (i-frame) + delayed lightning slash
        if (a.t <= SKILL1_DASH_END) {
          const u = Math.min(1, a.t / SKILL1_DASH_END);
          const eased = 1 - Math.pow(1 - u, 3);
          a.x = this.clampArenaX(a.skillStartX + (a.skillTargetX - a.skillStartX) * eased);
        }
        if (!a.hitDone && a.t >= SKILL1_DELAYED_AT) {
          a.hitDone = true;
          const hit = Math.abs(r.x - a.x) <= 78;
          const dmg = 12;
          this.emit({ type: 'skill1_slash', x: r.x, dir: a.facing, hit, damage: dmg });
          if (hit) {
            this.damageRaphael(dmg, 85, false, true, a.facing);
            this.addResolve(this.phase === 3 ? 16 : 12);
            if (this.phase === 3 && this.mode === 'boss') {
              a.followupWindow = FOLLOWUP_WINDOW;
              a.followupSource = 'skill1';
            }
          }
        }
        if (a.t >= SKILL1_TIME) {
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'followup': {
        // Phase 3 chain: lunge in, then a fast double cross-slash (Tebasan Silang Ganda).
        if (a.t <= 0.12) {
          const u = Math.min(1, a.t / 0.12);
          const eased = 1 - Math.pow(1 - u, 3);
          a.x = this.clampArenaX(a.skillStartX + (a.skillTargetX - a.skillStartX) * eased);
        } else {
          const desiredX = this.clampArenaX(r.x - a.facing * 26);
          a.x += (desiredX - a.x) * Math.min(1, dt * 16);
        }
        while (
          a.followupHitsDone < FOLLOWUP_HIT_TIMES.length &&
          a.t >= FOLLOWUP_HIT_TIMES[a.followupHitsDone]
        ) {
          a.followupHitsDone += 1;
          const dmg = a.followupHitsDone === 1 ? 9 : 15;
          const floorHp =
            this.phase === 1 ? RAPHAEL_PHASE_BREAK_HP + 1 : this.phase === 2 ? RAPHAEL_CRITICAL_HP + 1 : 2;
          const applied = Math.max(0, Math.min(dmg, r.hp - floorHp));
          this.damageRaphael(dmg, a.followupHitsDone === 1 ? 60 : 130, true, true, a.facing);
          this.emit({
            type: 'followup_hit',
            hitNum: a.followupHitsDone,
            x: r.x,
            dir: a.facing,
            damage: applied > 0 ? applied : dmg
          });
          this.addResolve(9);
          if (this.locked) {
            break;
          }
        }
        if (a.t >= FOLLOWUP_TIME) {
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'skill2': {
        // Gelombang Tekad: swing golok & fire mid-range crescent energy wave
        if (!a.hitDone && a.t >= SKILL2_FIRE_AT) {
          a.hitDone = true;
          this.projectiles.push({
            id: this.nextEntityId++,
            owner: 'asep',
            kind: 'asep_wave',
            x: a.x + a.facing * 20,
            y: 196,
            vx: a.facing * 245,
            dir: a.facing,
            radius: 22,
            damage: 14,
            life: 1.05,
            maxLife: 1.05
          });
          this.emit({ type: 'skill2_wave', x: a.x + a.facing * 20, dir: a.facing });
        }
        if (a.t >= SKILL2_TIME) {
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'charge': {
        // Charge-Release: the moment the player lets go of TEBAS, fire the wind wave.
        if (input.attackReleased) {
          if (a.skill2Cd <= 0) {
            this.startSkill2();
          } else {
            a.state = 'idle';
            a.t = 0;
          }
        } else if (!input.attackHeld) {
          // Input lost (e.g. window blur) cancels the charge without firing.
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'ult': {
        // Tebasan Surya Pungkasan: opening lunge -> physical hit-confirm -> cross-up
        // flurry -> heavy slam. Raphael only locks up the instant the first slash lands.
        if (a.t <= ULT_BLINK_END) {
          const u = Math.min(1, a.t / ULT_BLINK_END);
          const eased = 1 - Math.pow(1 - u, 3);
          a.x = this.clampArenaX(a.skillStartX + (a.skillTargetX - a.skillStartX) * eased);
        } else if (!a.ultConfirmed) {
          // The steel CLASH can trigger the instant the lunges meet, or in the short
          // window right after the blink if Raphael commits to his greatsword charge.
          if (this.tryUltClash()) {
            break;
          }
          if (!a.ultClashResolved) {
            a.ultClashResolved = true;
            const reach = (r.x - a.x) * a.facing;
            if (reach >= -24 && reach <= 118) {
              // Hit-confirm: the opening slash physically connects and locks the combo.
              a.ultConfirmed = true;
              r.state = 'stagger';
              r.t = 0;
              r.kbVx = 0;
              r.staggerDur = ULT_TIME + 0.55;
              r.hitDone = true;
              r.skillKind = 'none';
            }
          }
        }

        if (!a.ultConfirmed) {
          // Whiffed the opening strike: recover without locking the boss.
          // Phase 3 keeps the steel-lock window open wider so a Drag-Slash clash reads clearly.
          if (a.t >= ULT_BLINK_END + (this.phase === 3 ? 0.32 : 0.18)) {
            a.state = 'idle';
            a.t = 0;
          }
          break;
        }

        if (!a.skillFinisherDone && a.skillHitsDone > 0) {
          const desiredX = this.clampArenaX(r.x + a.ultCrossSide * 27);
          a.x += (desiredX - a.x) * Math.min(1, dt * 22);
        }

        while (
          a.skillHitsDone < ULT_HIT_TIMES.length &&
          a.t >= ULT_HIT_TIMES[a.skillHitsDone]
        ) {
          a.skillHitsDone += 1;
          // Cross-up: shear through the body, alternating front and back.
          a.ultCrossSide = -a.ultCrossSide;
          a.x = this.clampArenaX(r.x + a.ultCrossSide * 28);
          a.facing = r.x >= a.x ? 1 : -1;
          const dmg = 5;
          const floorHp =
            this.phase === 1 ? RAPHAEL_PHASE_BREAK_HP + 1 : this.phase === 2 ? RAPHAEL_CRITICAL_HP + 1 : 2;
          const applied = Math.max(0, Math.min(dmg, r.hp - floorHp));
          if (applied > 0) {
            r.hp -= applied;
          }
          r.kbVx = a.facing * 20;
          this.emit({
            type: 'ult_hit',
            hitNum: a.skillHitsDone,
            x: r.x,
            dir: a.facing,
            damage: applied > 0 ? applied : dmg
          });
        }

        if (!a.skillFinisherDone && a.t >= ULT_FINISHER_AT) {
          a.skillFinisherDone = true;
          a.facing = r.x >= a.x ? 1 : -1;
          a.x = this.clampArenaX(r.x - a.facing * 30);
          const finisherDmg = this.phase === 3 ? 26 : 20;
          this.emit({
            type: 'ult_finisher',
            x: a.x,
            hitX: r.x,
            dir: a.facing,
            damage: finisherDmg
          });
          this.damageRaphael(finisherDmg, 230, true, true, a.facing);
          this.addResolve(18);
          a.buffTimer = TEKAD_BUFF_DURATION;
          this.emit({ type: 'tekad_buff_start', x: a.x });
          if (!this.locked) {
            r.state = 'stagger';
            r.t = 0;
            r.staggerDur = 1.5;
          }
        }

        if (a.t >= ULT_TIME) {
          a.state = 'idle';
          a.t = 0;
        }
        break;
      }

      case 'down':
        break;
    }
  }

  private startAttack(step: number): void {
    const a = this.asep;
    a.state = 'attack';
    a.step = step;
    a.t = 0;
    a.buffered = false;
    a.hitDone = false;
    a.facing = this.raphael.x >= a.x ? 1 : -1;
  }

  private startParry(): void {
    this.asep.facing = this.raphael.x >= this.asep.x ? 1 : -1;
    this.asep.state = 'parry';
    this.asep.t = 0;
    this.asep.step = 0;
  }

  private startDash(move: number): void {
    const a = this.asep;
    const toward = this.raphael.x >= a.x ? 1 : -1;
    // Dash where you push; otherwise back away from Raphael.
    a.dashDir = move !== 0 ? move : -toward;
    a.state = 'dash';
    a.t = 0;
    a.step = 0;
    a.dashAttackWindow = DASH_ATTACK_WINDOW;
    a.dashCd = a.buffTimer > 0 ? DASH_COOLDOWN * 0.7 : DASH_COOLDOWN;
    a.invuln = Math.max(a.invuln, DASH_TIME + 0.06);
    a.evadeCounted = false;
    this.emit({ type: 'dash', x: a.x, dir: a.dashDir });
  }

  private startCharge(): void {
    const a = this.asep;
    a.state = 'charge';
    a.t = 0;
    a.step = 0;
    a.buffered = false;
    a.hitDone = false;
    a.facing = this.raphael.x >= a.x ? 1 : -1;
  }

  private startSkill1(): void {
    const a = this.asep;
    const r = this.raphael;
    const dir = r.x >= a.x ? 1 : -1;
    const fromX = a.x;
    const targetX = this.clampArenaX(r.x + dir * 36);
    a.facing = dir;
    a.state = 'skill1';
    a.t = 0;
    a.step = 0;
    a.hitDone = false;
    a.skill1Cd = SKILL1_CD;
    a.invuln = Math.max(a.invuln, SKILL1_DASH_END + 0.08);
    a.skillStartX = fromX;
    a.skillTargetX = targetX;
    a.evadeCounted = false;
    this.emit({ type: 'skill1_dash', fromX, toX: targetX, dir });
  }

  private startSkill2(): void {
    const a = this.asep;
    const r = this.raphael;
    a.facing = r.x >= a.x ? 1 : -1;
    a.state = 'skill2';
    a.t = 0;
    a.step = 0;
    a.hitDone = false;
    a.skill2Cd = SKILL2_CD;
  }

  /** Phase 3 chained cross-slash (Tebasan Silang Ganda) after a riposte or Kilat hit. */
  private startFollowup(source: 'riposte' | 'skill1'): void {
    const a = this.asep;
    const r = this.raphael;
    const dir = r.x >= a.x ? 1 : -1;
    a.state = 'followup';
    a.t = 0;
    a.step = 0;
    a.hitDone = false;
    a.buffered = false;
    a.followupWindow = 0;
    a.followupHitsDone = 0;
    a.facing = dir;
    a.kbVx = 0;
    a.invuln = Math.max(a.invuln, FOLLOWUP_TIME + 0.18);
    a.skillStartX = a.x;
    a.skillTargetX = this.clampArenaX(r.x - dir * 26);
    this.emit({ type: 'followup_start', source, fromX: a.x, toX: a.skillTargetX, dir });
  }

  private resolveAsepSwing(s: ComboStep): void {
    const a = this.asep;
    const r = this.raphael;
    const reach = (r.x - a.x) * a.facing;
    const hit = reach >= -8 && reach <= s.range;
    this.emit({ type: 'swing', step: a.step, x: a.x, dir: a.facing, hit });
    if (hit) {
      const heavy = a.step === this.comboSteps().length;
      this.damageRaphael(s.damage, s.knockback, false, heavy, a.facing);
      const resolveBase = heavy ? 10 : 6;
      this.addResolve(this.phase === 3 ? Math.round(resolveBase * 1.35) : resolveBase);
    }
  }

  /** Active combo used by Asep: a wild 4-hit chain in Ending B Phase 3, otherwise the 3-hit chain. */
  private comboSteps(): readonly ComboStep[] {
    return this.mode === 'boss' && this.phase === 3 ? P3_COMBO : COMBO;
  }

  /** Phase 3 lets the Gelombang charge release noticeably faster. */
  private tebasChargeTime(): number {
    return this.mode === 'boss' && this.phase === 3 ? TEBAS_CHARGE_TIME * 0.62 : TEBAS_CHARGE_TIME;
  }

  private addResolve(amount: number): void {
    const a = this.asep;
    const before = a.resolve;
    a.resolve = Math.min(RESOLVE_MAX, a.resolve + amount);
    if (before < RESOLVE_MAX && a.resolve >= RESOLVE_MAX) {
      this.emit({ type: 'resolve_ready' });
    }
  }

  private damageRaphael(
    amount: number,
    knockback: number,
    fromSpecial: boolean,
    heavy = true,
    hitDir?: number
  ): void {
    const a = this.asep;
    const r = this.raphael;
    const dir = hitDir ?? a.facing;

    const bonus = r.state === 'stagger' ? 1.5 : 1;
    const buffMult = !fromSpecial && a.buffTimer > 0 ? 1.35 : 1;
    const dmg = Math.round(amount * bonus * buffMult * this.asepDamageMult);
    r.hp -= dmg;
    this.emit({ type: 'hit_raphael', x: r.x, damage: dmg, heavy, dir });

    // Phase 3 escalation at <= 50% HP: one-shot rage transition into desperation.
    // A brief in-engine stagger lets the roar / crimson aura burst breathe without
    // cutting into the story dialogue.
    if (
      this.mode === 'boss' &&
      this.phase === 3 &&
      !r.desperation &&
      r.hp > 1 &&
      r.hp <= RAPHAEL_P3_MAX_HP * 0.5
    ) {
      r.desperation = true;
      r.drag = false;
      r.leap = false;
      r.lunge = false;
      r.frenzy = false;
      r.skillKind = 'none';
      r.state = 'stagger';
      r.t = 0;
      r.staggerDur = 0.9;
      r.kbVx = 0;
      this.emit({ type: 'raphael_desperation_start', x: r.x });
    }

    const armored = r.state === 'windup' || r.state === 'strike';
    r.kbVx = dir * knockback * (armored ? 0.25 : 1);

    if (!armored && r.state !== 'stagger' && !fromSpecial) {
      r.state = 'hurt';
      r.t = 0;
      r.hurtDur = knockback > 60 ? 0.34 : 0.16;
      r.hitDone = true;
    }

    if (this.mode === 'skirmish') {
      if (r.hp <= 0) {
        r.hp = 0;
        this.pending = 'skirmish_victory';
        this.locked = true;
      }
      return;
    }

    if (this.phase === 1 && r.hp <= RAPHAEL_PHASE_BREAK_HP) {
      r.hp = RAPHAEL_PHASE_BREAK_HP;
      this.pending = 'phase_break';
      this.locked = true;
    } else if (this.phase === 2 && r.hp <= RAPHAEL_CRITICAL_HP) {
      r.hp = RAPHAEL_CRITICAL_HP;
      this.pending = 'climax';
      this.locked = true;
    } else if (this.phase === 3 && r.hp <= 1) {
      r.hp = 1;
      this.pending = 'phase3_finisher_prompt';
      this.locked = true;
    }
  }

  public getRaphaelAttackKind(): RaphaelAttackKind {
    const r = this.raphael;
    if (this.mode === 'skirmish') {
      return 'elite_thrust';
    }
    if (r.skillKind !== 'none') {
      return r.skillKind;
    }
    if (r.drag) {
      return 'p3_drag';
    }
    if (r.leap) {
      return 'p3_leap';
    }
    if (r.frenzy) {
      return 'p3_frenzy';
    }
    if (r.lunge) {
      return 'p2_lunge';
    }
    if (this.phase === 1) {
      return 'p1_cleave';
    }
    if (r.hitIndex === 0) {
      return 'p2_combo1';
    }
    if (r.hitIndex === 1 && r.comboLen >= 3) {
      return 'p2_combo2';
    }
    return r.comboLen >= 2 && r.hitIndex === r.comboLen - 1 ? 'p2_slam' : 'p2_combo2';
  }

  // ------------------------------------------------------------ Raphael

  private updateRaphael(dt: number): void {
    const a = this.asep;
    const r = this.raphael;
    const phase2 = this.phase >= 2;
    const phase3 = this.phase === 3;

    r.t += dt;
    r.moving = false;
    r.crescentCd = Math.max(0, r.crescentCd - dt);
    r.eruptionCd = Math.max(0, r.eruptionCd - dt);
    r.eclipseCd = Math.max(0, r.eclipseCd - dt);
    r.x = this.clampArenaX(r.x + r.kbVx * dt);
    r.kbVx *= Math.exp(-9 * dt);

    const dx = a.x - r.x;
    const dist = Math.abs(dx);

    switch (r.state) {
      case 'idle': {
        r.facing = dx >= 0 ? 1 : -1;
        r.thinkTimer -= dt;
        const speed =
          this.mode === 'skirmish' ? 62 : phase3 ? (r.desperation ? 112 : 96) : phase2 ? 84 : 54;

        if (dist > 50) {
          r.x = this.clampArenaX(r.x + r.facing * speed * dt);
          r.moving = true;
        } else if (dist < 22) {
          r.x = this.clampArenaX(r.x - r.facing * 36 * dt);
          r.moving = true;
        }

        if (r.thinkTimer <= 0 && a.state !== 'down') {
          const canEclipse =
            this.mode === 'boss' &&
            (phase3 || (phase2 && r.hp <= RAPHAEL_ULT_UNLOCK_HP)) &&
            r.eclipseCd <= 0;
          if (phase3) {
            // --- Phase 3: pure Berserk moveset (Drag-Slash / Leap-Slam / Frenzy).
            if (canEclipse && Math.random() < (r.desperation ? 0.28 : 0.36)) {
              this.startRaphaelSkill('p3_eclipse');
            } else if (r.desperation && dist <= 96 && r.eruptionCd <= 0 && Math.random() < 0.5) {
              // Desperation chain: Seret Pedang -> Tebasan Silang Ganda -> Gelombang Gelap.
              this.startRaphaelSkill('p3_desperation');
            } else if (dist <= 68) {
              this.startRaphaelAttack(r.desperation && Math.random() < 0.5 ? 'drag' : 'close');
            } else if (dist >= 72 && dist <= 180) {
              this.startRaphaelAttack(Math.random() < 0.5 ? 'leap' : 'drag');
            } else {
              r.thinkTimer = r.desperation ? 0.05 : 0.08;
            }
          } else if (canEclipse && Math.random() < 0.36) {
            this.startRaphaelSkill('p3_eclipse');
          } else if (this.mode === 'boss' && phase2 && dist <= 74 && r.eruptionCd <= 0 && Math.random() < 0.42) {
            this.startRaphaelSkill('p2_eruption');
          } else if (this.mode === 'boss' && phase2 && dist >= 74 && r.crescentCd <= 0 && Math.random() < 0.56) {
            this.startRaphaelSkill('p2_crescent');
          } else if (dist <= 62) {
            this.startRaphaelAttack('close');
          } else if (this.mode === 'boss' && phase2 && dist >= 78 && dist <= 150 && Math.random() < 0.5) {
            this.startRaphaelAttack('lunge');
          } else {
            r.thinkTimer = 0.12;
          }
        }
        break;
      }

      case 'windup': {
        // Keep tracking the player while telegraphing (until committed).
        if (!r.lunge && !r.leap && r.skillKind === 'none' && r.t < 0.12) {
          r.facing = dx >= 0 ? 1 : -1;
        }
        const windup = this.raphaelWindupTime();
        if (r.t >= windup) {
          r.state = 'strike';
          r.t = 0;
          r.hitDone = false;
          r.eclipseHitsDone = 0;
          this.emit({ type: 'strike', x: r.x, dir: r.facing, kind: this.getRaphaelAttackKind() });
        }
        break;
      }

      case 'strike': {
        if (r.skillKind === 'p2_crescent') {
          const active = 0.22;
          if (!r.hitDone) {
            r.hitDone = true;
            this.projectiles.push({
              id: this.nextEntityId++,
              owner: 'raphael',
              kind: 'raphael_crescent',
              x: r.x + r.facing * 24,
              y: 214,
              vx: r.facing * 190,
              dir: r.facing,
              radius: 22,
              damage: 13,
              life: 1.6,
              maxLife: 1.6
            });
            this.emit({ type: 'raphael_crescent', x: r.x + r.facing * 24, dir: r.facing });
          }
          if (r.t >= active) {
            r.state = 'recover';
            r.t = 0;
          }
          break;
        }

        if (r.skillKind === 'p2_eruption') {
          const active = 0.26;
          if (!r.hitDone) {
            r.hitDone = true;
            const dir = a.x >= r.x ? 1 : -1;
            const pillarXs = [
              this.clampArenaX(r.x + dir * 10),
              this.clampArenaX(r.x + dir * 52),
              this.clampArenaX(r.x + dir * 94)
            ];
            for (let i = 0; i < pillarXs.length; i++) {
              const px = pillarXs[i];
              const delay = 0.16 + i * 0.17;
              this.hazards.push({
                id: this.nextEntityId++,
                kind: 'dark_pillar',
                x: px,
                radius: 24,
                telegraph: delay,
                maxTelegraph: delay,
                active: 0.26,
                damage: 14,
                hitDone: false
              });
            }
            this.emit({ type: 'raphael_eruption', x: r.x, pillarXs });
          }
          if (r.t >= active) {
            r.state = 'recover';
            r.t = 0;
          }
          break;
        }

        if (r.skillKind === 'p3_eclipse') {
          const active = 0.96;
          const chargeEnd = 0.62;
          const slashTimes = [0.14, 0.38];
          if (r.t < chargeEnd) {
            r.facing = dx >= 0 ? 1 : -1;
            r.x = this.clampArenaX(r.x + r.facing * 95 * dt);
          }
          while (r.eclipseHitsDone < slashTimes.length && r.t >= slashTimes[r.eclipseHitsDone]) {
            r.eclipseHitsDone += 1;
            this.emit({
              type: 'raphael_eclipse_slash',
              hitNum: r.eclipseHitsDone,
              x: r.x,
              dir: r.facing
            });
            this.resolveRaphaelMeleeCheck(64, 11);
          }
          if (!r.hitDone && r.t >= 0.72) {
            // Earthshatter Slam: a wide marble shockwave erupts to both sides.
            r.hitDone = true;
            this.hazards.push({
              id: this.nextEntityId++,
              kind: 'eclipse_shockwave',
              x: r.x,
              radius: 88,
              telegraph: 0.06,
              maxTelegraph: 0.06,
              active: 0.26,
              damage: 18,
              hitDone: false
            });
            this.emit({ type: 'raphael_eclipse_slam', x: r.x });
          }
          if (r.t >= active) {
            r.state = 'recover';
            r.t = 0;
          }
          break;
        }

        if (r.skillKind === 'p3_desperation') {
          // Desperation chain: roar -> two cross slashes -> dark pressure wave.
          const active = 0.92;
          const slashTimes = [0.22, 0.46];
          if (r.t < 0.18) {
            r.facing = dx >= 0 ? 1 : -1;
            r.x = this.clampArenaX(r.x + r.facing * 60 * dt);
          }
          while (r.eclipseHitsDone < slashTimes.length && r.t >= slashTimes[r.eclipseHitsDone]) {
            r.eclipseHitsDone += 1;
            this.emit({
              type: 'raphael_desperation_slash',
              hitNum: r.eclipseHitsDone,
              x: r.x,
              dir: r.facing
            });
            this.resolveRaphaelMeleeCheck(72, 12);
          }
          if (!r.hitDone && r.t >= 0.66) {
            // Gelombang Gelap: a mid-range dark pressure wave crashes toward Asep.
            r.hitDone = true;
            this.projectiles.push({
              id: this.nextEntityId++,
              owner: 'raphael',
              kind: 'raphael_dark_wave',
              x: r.x + r.facing * 24,
              y: 208,
              vx: r.facing * 210,
              dir: r.facing,
              radius: 24,
              damage: 15,
              life: 1.7,
              maxLife: 1.7
            });
            this.emit({ type: 'raphael_dark_wave', x: r.x + r.facing * 24, dir: r.facing });
          }
          if (r.t >= active) {
            r.state = 'recover';
            r.t = 0;
          }
          break;
        }

        const active = r.leap ? 0.18 : r.drag ? 0.22 : r.lunge ? 0.16 : 0.12;
        const lungeDist = r.leap ? 115 : r.drag ? 95 : r.lunge ? 105 : this.mode === 'skirmish' ? 30 : 24;
        r.x = this.clampArenaX(r.x + r.facing * (lungeDist / active) * dt);

        if (!r.hitDone) {
          this.resolveRaphaelStrike();
        }
        if (r.t >= active) {
          r.state = 'recover';
          r.t = 0;
        }
        break;
      }

      case 'recover': {
        if (r.t >= this.raphaelRecoverTime()) {
          r.hitIndex += 1;
          if (r.hitIndex < r.comboLen) {
            r.state = 'windup';
            r.t = 0;
            r.facing = dx >= 0 ? 1 : -1;
            this.emit({ type: 'windup', lunge: false, leap: false, kind: this.getRaphaelAttackKind() });
          } else {
            r.state = 'idle';
            r.t = 0;
            r.thinkTimer = phase3
              ? r.desperation
                ? 0.1 + Math.random() * 0.12
                : 0.18 + Math.random() * 0.2
              : phase2
                ? 0.25 + Math.random() * 0.3
                : 0.5 + Math.random() * 0.45;
          }
        }
        break;
      }

      case 'hurt': {
        if (r.t >= r.hurtDur) {
          r.state = 'idle';
          r.t = 0;
          r.thinkTimer = Math.min(r.thinkTimer, phase3 ? 0.22 : 0.3);
        }
        break;
      }

      case 'stagger': {
        if (r.t >= r.staggerDur) {
          r.state = 'idle';
          r.t = 0;
          r.thinkTimer = phase3 ? 0.25 : 0.35;
        }
        break;
      }
    }
  }

  private startRaphaelAttack(mode: 'close' | 'lunge' | 'leap' | 'drag'): void {
    const r = this.raphael;
    r.lunge = mode === 'lunge';
    r.leap = mode === 'leap';
    r.drag = mode === 'drag';
    r.frenzy = false;
    r.skillKind = 'none';
    r.hitIndex = 0;
    if (r.lunge || r.leap || r.drag) {
      r.comboLen = 1;
    } else if (this.phase === 1) {
      r.comboLen = 1;
    } else if (this.phase === 3) {
      // Phase 3 is a pure Berserk moveset: every close-range commit is the
      // Frenzy 4-Hit Silang instead of the Phase 2 combo chains.
      r.frenzy = true;
      r.comboLen = 4;
    } else {
      const roll = Math.random();
      r.comboLen = roll < 0.4 ? 1 : roll < 0.75 ? 2 : 3;
    }
    r.state = 'windup';
    r.t = 0;
    r.hitDone = false;
    this.emit({ type: 'windup', lunge: r.lunge, leap: r.leap, kind: this.getRaphaelAttackKind() });
  }

  private startRaphaelSkill(
    kind: 'p2_crescent' | 'p2_eruption' | 'p3_eclipse' | 'p3_desperation'
  ): void {
    const r = this.raphael;
    r.lunge = false;
    r.leap = false;
    r.drag = false;
    r.frenzy = false;
    r.skillKind = kind;
    r.hitIndex = 0;
    r.comboLen = 1;
    r.eclipseHitsDone = 0;
    if (kind === 'p2_crescent') {
      r.crescentCd = this.phase === 3 ? 4.8 : 6.0;
    } else if (kind === 'p2_eruption') {
      r.eruptionCd = this.phase === 3 ? 6.8 : 8.5;
    } else if (kind === 'p3_desperation') {
      r.eruptionCd = 5.0;
    } else {
      r.eclipseCd = 14.0;
      this.emit({ type: 'raphael_eclipse_start', x: r.x });
    }
    r.state = 'windup';
    r.t = 0;
    r.hitDone = false;
    this.emit({ type: 'windup', lunge: false, leap: false, kind });
  }

  public raphaelWindupTime(): number {
    const r = this.raphael;
    if (this.mode === 'skirmish') {
      return 0.65;
    }
    if (r.skillKind === 'p3_eclipse') {
      return 0.85;
    }
    if (r.skillKind === 'p3_desperation') {
      return 0.4;
    }
    if (r.skillKind === 'p2_eruption') {
      return 0.56;
    }
    if (r.skillKind === 'p2_crescent') {
      return 0.48;
    }
    if (r.drag) {
      return r.desperation ? 0.34 : 0.5;
    }
    if (r.leap) {
      return 0.44;
    }
    if (r.lunge) {
      return 0.45;
    }
    if (r.frenzy) {
      return r.hitIndex === 0 ? 0.3 : 0.2;
    }
    if (this.phase === 1) {
      return 0.6;
    }
    return r.hitIndex === 0 ? 0.38 : 0.24;
  }

  public raphaelRecoverTime(): number {
    const r = this.raphael;
    if (this.mode === 'skirmish') {
      return 0.8;
    }
    if (r.skillKind === 'p3_eclipse') {
      return 0.78;
    }
    if (r.skillKind === 'p3_desperation') {
      return 0.5;
    }
    if (r.skillKind === 'p2_eruption') {
      return 0.62;
    }
    if (r.skillKind === 'p2_crescent') {
      return 0.55;
    }
    if (r.drag) {
      return r.desperation ? 0.42 : 0.6;
    }
    if (r.leap) {
      return 0.56;
    }
    if (r.lunge) {
      return 0.65;
    }
    if (r.frenzy) {
      return r.hitIndex >= r.comboLen - 1 ? 0.48 : 0.08;
    }
    if (this.phase === 1) {
      return 0.7;
    }
    return r.hitIndex >= r.comboLen - 1 ? 0.55 : 0.1;
  }

  private raphaelStrikeDamage(): number {
    const r = this.raphael;
    if (this.mode === 'skirmish') {
      return 8;
    }
    if (r.leap) {
      return 16;
    }
    if (r.drag) {
      return 16;
    }
    if (r.lunge) {
      return 15;
    }
    if (r.frenzy) {
      return 11;
    }
    if (this.phase === 1) {
      return 12;
    }
    return r.hitIndex === r.comboLen - 1 && r.comboLen > 1 ? 14 : 10;
  }

  private resolveRaphaelStrike(): void {
    const a = this.asep;
    const r = this.raphael;
    const reach =
      this.mode === 'skirmish'
        ? 58
        : r.leap
          ? 64
          : r.drag
            ? 70
            : r.lunge
              ? 60
              : this.phase === 1
                ? 54
                : 56;
    const dist = (a.x - r.x) * r.facing;

    if (dist < -10 || dist > reach || a.state === 'down') {
      return;
    }

    if (a.state === 'parry' && a.t <= PARRY_ACTIVE) {
      r.hitDone = true;
      this.onPerfectParry();
      return;
    }

    if (a.state === 'dash' || a.state === 'special' || a.state === 'skill1' || a.state === 'ult' || a.state === 'riposte' || a.state === 'followup' || a.invuln > 0) {
      if ((a.state === 'dash' || a.state === 'skill1') && !a.evadeCounted) {
        a.evadeCounted = true;
        this.addResolve(6);
        this.emit({ type: 'evade', x: a.x, dir: a.dashDir });
      }
      return;
    }

    r.hitDone = true;
    this.damageAsep(this.raphaelStrikeDamage());
  }

  private resolveRaphaelMeleeCheck(reach: number, damage: number): void {
    const a = this.asep;
    const r = this.raphael;
    const dist = (a.x - r.x) * r.facing;
    if (dist < -16 || dist > reach || a.state === 'down') {
      return;
    }
    if (a.state === 'parry' && a.t <= PARRY_ACTIVE) {
      this.onPerfectParry();
      return;
    }
    if (a.state === 'dash' || a.state === 'special' || a.state === 'skill1' || a.state === 'ult' || a.state === 'riposte' || a.state === 'followup' || a.invuln > 0) {
      return;
    }
    this.damageAsep(damage);
  }

  private updateProjectiles(dt: number): void {
    const a = this.asep;
    const r = this.raphael;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.life -= dt;
      if (p.life <= 0 || p.x < this.arenaMinX - 40 || p.x > this.arenaMaxX + 40) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.owner === 'asep') {
        if (Math.abs(p.x - r.x) <= p.radius + 14) {
          this.damageRaphael(p.damage, 120, false, true, p.dir);
          this.addResolve(this.phase === 3 ? 14 : 10);
          this.projectiles.splice(i, 1);
        }
      } else if (a.state !== 'down' && Math.abs(p.x - a.x) <= p.radius + 10) {
        if (a.state === 'parry' && a.t <= PARRY_ACTIVE) {
          this.emit({ type: 'projectile_parry', x: p.x, dir: p.dir });
          this.addResolve(18);
          a.invuln = Math.max(a.invuln, 0.28);
          this.projectiles.splice(i, 1);
          continue;
        }
        if (a.state === 'dash' || a.state === 'special' || a.state === 'skill1' || a.state === 'ult' || a.state === 'riposte' || a.state === 'followup' || a.invuln > 0) {
          if ((a.state === 'dash' || a.state === 'skill1') && !a.evadeCounted) {
            a.evadeCounted = true;
            this.addResolve(6);
            this.emit({ type: 'evade', x: a.x, dir: a.dashDir });
          }
          continue;
        }
        this.damageAsep(p.damage);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateHazards(dt: number): void {
    const a = this.asep;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.telegraph > 0) {
        h.telegraph = Math.max(0, h.telegraph - dt);
        continue;
      }
      h.active -= dt;
      if (!h.hitDone && a.state !== 'down' && Math.abs(a.x - h.x) <= h.radius) {
        if (a.state === 'parry' && a.t <= PARRY_ACTIVE) {
          h.hitDone = true;
          this.emit({ type: 'projectile_parry', x: a.x, dir: a.facing });
          this.addResolve(15);
          a.invuln = Math.max(a.invuln, 0.25);
        } else if (
          a.state !== 'dash' &&
          a.state !== 'special' &&
          a.state !== 'skill1' &&
          a.state !== 'ult' &&
          a.state !== 'riposte' &&
          a.state !== 'followup' &&
          a.invuln <= 0
        ) {
          h.hitDone = true;
          this.damageAsep(h.damage);
        }
      }
      if (h.active <= 0) {
        this.hazards.splice(i, 1);
      }
    }
  }

  private onPerfectParry(): void {
    const a = this.asep;
    const r = this.raphael;
    const dir = r.x >= a.x ? 1 : -1;
    this.emit({ type: 'parry', x: (a.x + r.x) / 2, dir });
    this.addResolve(25);
    r.state = 'stagger';
    r.t = 0;
    r.staggerDur = this.phase === 1 ? 1.25 : 1.0;
    r.kbVx = -r.facing * 45;
    a.facing = dir;
    a.state = 'riposte';
    a.t = 0;
    a.hitDone = false;
    a.invuln = RIPOSTE_TIME + 0.2;
  }

  private damageAsep(amount: number): void {
    const a = this.asep;
    const r = this.raphael;
    const dir = a.x >= r.x ? 1 : -1;
    if (this.phase === 3) {
      a.hp = Math.max(1, a.hp - amount);
    } else {
      a.hp -= amount;
    }
    this.addResolve(this.phase === 3 ? 6 : 4);
    this.emit({ type: 'hit_asep', x: a.x, damage: amount, dir });

    a.state = 'hurt';
    a.t = 0;
    a.step = 0;
    a.buffered = false;
    a.kbVx = dir * 150;
    a.invuln = this.phase === 3 && a.hp <= 1 ? 0.9 : 0.75;

    if (this.phase === 3 && a.hp <= 1) {
      this.emit({ type: 'asep_critical_1hp', x: a.x });
    } else if (a.hp <= 0) {
      a.hp = 0;
      a.state = 'down';
      a.t = 0;
      this.pending = 'asep_down';
      this.locked = true;
    }
  }

  private separate(): void {
    const a = this.asep;
    const r = this.raphael;
    const gap = Math.abs(a.x - r.x);
    if (gap < 36 && a.state !== 'dash' && a.state !== 'skill1' && a.state !== 'ult' && a.state !== 'followup') {
      const push = (36 - gap) / 2;
      const dir = a.x >= r.x ? 1 : -1;
      a.x = this.clampArenaX(a.x + dir * push);
      r.x = this.clampArenaX(r.x - dir * push);
    }
  }

  private clampArenaX(x: number): number {
    return Math.max(this.arenaMinX, Math.min(this.arenaMaxX, x));
  }
}
