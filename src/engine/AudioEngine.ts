import { AmbientTrack, BgmTrack, VoicePitch } from '../types';

import bgmTitle from '../assets/audio/bgm/title.mp3';
import bgmAlunAlun from '../assets/audio/bgm/alun_alun.mp3';
import bgmTamanIstana from '../assets/audio/bgm/taman_istana.mp3';
import bgmKoridorIstana from '../assets/audio/bgm/koridor_istana.mp3';
import bgmKoridorSkirmish from '../assets/audio/bgm/bgm_koridor_skirmish.mp3';
import bgmBattle from '../assets/audio/bgm/battle.mp3';
import bgmBattleIntense from '../assets/audio/bgm/battle_intense.mp3';
import bgmBattlePhase3 from '../assets/audio/bgm/battle_phase3.mp3';
import bgmEndingA from '../assets/audio/bgm/ending_a.mp3';
import bgmEndingB from '../assets/audio/bgm/ending_b.mp3';
import bgmEndingBRequiem from '../assets/audio/bgm/ending_b_requiem.mp3';
import bgmEndingC from '../assets/audio/bgm/ending_c.mp3';
import bgmScuba from '../assets/audio/bgm/scuba.mp3';

import sfxPaperUnroll from '../assets/audio/sfx/sfx_paper_unroll.mp3';
import sfxArmorMarch from '../assets/audio/sfx/sfx_armor_march.mp3';
import sfxIronShackle from '../assets/audio/sfx/sfx_iron_shackle.mp3';
import sfxDawnBirds from '../assets/audio/sfx/sfx_dawn_birds.mp3';

import sfxGolokSlash from '../assets/audio/sfx/sfx_golok_slash.mp3';
import sfxRaphaelCleave from '../assets/audio/sfx/sfx_raphael_cleave.mp3';
import sfxParryClang from '../assets/audio/sfx/sfx_parry_clang.mp3';
import sfxBladeHit from '../assets/audio/sfx/sfx_blade_hit.mp3';
import sfxDashWhoosh from '../assets/audio/sfx/sfx_dash_whoosh.mp3';
import sfxSkillBurst from '../assets/audio/sfx/sfx_skill_burst.mp3';
import sfxSpearThrust from '../assets/audio/sfx/sfx_spear_thrust.mp3';
import sfxArmorShatter from '../assets/audio/sfx/sfx_armor_shatter.mp3';
import sfxWeaponDrop from '../assets/audio/sfx/sfx_weapon_drop.mp3';
import sfxHeavyStomp from '../assets/audio/sfx/sfx_heavy_stomp.mp3';
import sfxKissChime from '../assets/audio/sfx/sfx_kiss_chime.mp3';
import ambTamanIstana from '../assets/audio/ambient/ambient_taman_istana.mp3';

const MUTE_STORAGE_KEY = 'kisah_asep_muted';
const BGM_VOL_STORAGE_KEY = 'kisah_asep_bgm_vol';

type Mp3SfxId =
  | 'paper_unroll'
  | 'armor_march'
  | 'iron_shackle'
  | 'dawn_birds'
  | 'golok_slash'
  | 'raphael_cleave'
  | 'parry_clang'
  | 'blade_hit'
  | 'dash_whoosh'
  | 'skill_burst'
  | 'spear_thrust'
  | 'armor_shatter'
  | 'weapon_drop'
  | 'heavy_stomp'
  | 'kiss_chime'
  | 'dawn_wind';

const SFX_URLS: Record<Mp3SfxId, string> = {
  paper_unroll: sfxPaperUnroll,
  armor_march: sfxArmorMarch,
  iron_shackle: sfxIronShackle,
  dawn_birds: sfxDawnBirds,
  golok_slash: sfxGolokSlash,
  raphael_cleave: sfxRaphaelCleave,
  parry_clang: sfxParryClang,
  blade_hit: sfxBladeHit,
  dash_whoosh: sfxDashWhoosh,
  skill_burst: sfxSkillBurst,
  spear_thrust: sfxSpearThrust,
  armor_shatter: sfxArmorShatter,
  weapon_drop: sfxWeaponDrop,
  heavy_stomp: sfxHeavyStomp,
  kiss_chime: sfxKissChime,
  dawn_wind: ambTamanIstana
};

export interface BgmPlaybackInfo {
  track: BgmTrack;
  isPlaying: boolean;
  isPaused: boolean;
  currentTime: number;
  duration: number;
  isSynthFallback: boolean;
}

export interface BgmPlayOptions {
  playbackRate?: number;
  preservesPitch?: boolean;
  fadeInMs?: number;
  volumeScale?: number;
}

const BGM_URLS: Record<Exclude<BgmTrack, 'none'>, string> = {
  title: bgmTitle,
  alun_alun: bgmAlunAlun,
  taman_istana: bgmTamanIstana,
  koridor_istana: bgmKoridorIstana,
  koridor_skirmish: bgmKoridorSkirmish,
  battle: bgmBattle,
  battle_intense: bgmBattleIntense,
  battle_phase3: bgmBattlePhase3,
  ending_a: bgmEndingA,
  ending_b: bgmEndingB,
  ending_b_requiem: bgmEndingBRequiem,
  ending_c: bgmEndingC
};

// Balanced below WebAudio SFX peak gains (0.03-0.19) so mastered MP3s don't drown out combat/UI cues
const BGM_VOLUMES: Record<Exclude<BgmTrack, 'none'>, number> = {
  title: 0.36,
  alun_alun: 0.34,
  taman_istana: 0.36,
  koridor_istana: 0.34,
  koridor_skirmish: 0.36,
  battle: 0.36,
  battle_intense: 0.38,
  battle_phase3: 0.40,
  ending_a: 0.38,
  ending_b: 0.40,
  ending_b_requiem: 0.42,
  ending_c: 0.38
};

const AMBIENT_VOLUMES: Record<Exclude<AmbientTrack, 'none'>, number> = {
  alun_alun: 0.22,
  taman_istana: 0.22,
  koridor_istana: 0.20,
  bukit_lonceng: 0.26
};

interface SequencerTrack {
  stepMs: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  leadGain: number;
  bassGain: number;
  leadNotes: readonly (number | null)[];
  bassNotes: readonly (number | null)[];
}

// MIDI note helper -> frequency in Hz
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const TRACKS: Record<Exclude<BgmTrack, 'none'>, SequencerTrack> = {
  // Melancholic minor music-box
  title: {
    stepMs: 360,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadGain: 0.065,
    bassGain: 0.045,
    leadNotes: [
      69, null, 72, 76, 74, null, 72, 69,
      64, null, 69, 71, 72, null, 69, null,
      69, null, 72, 76, 79, null, 76, 74,
      72, 71, 69, null, 64, null, null, null
    ],
    bassNotes: [
      45, null, null, null, 52, null, null, null,
      48, null, null, null, 45, null, null, null,
      41, null, null, null, 48, null, null, null,
      43, null, null, null, 45, null, null, null
    ]
  },
  // Warm Nusantara pelog-ish afternoon melody
  alun_alun: {
    stepMs: 280,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadGain: 0.06,
    bassGain: 0.04,
    leadNotes: [
      62, 64, 69, null, 71, 69, 64, null,
      62, 64, 65, 64, 62, null, 57, null,
      62, 69, 71, null, 74, 71, 69, 64,
      65, 64, 62, null, 57, null, null, null
    ],
    bassNotes: [
      50, null, null, 50, 45, null, null, null,
      46, null, null, 46, 45, null, null, null,
      50, null, null, 50, 47, null, null, null,
      46, null, 45, null, 50, null, null, null
    ]
  },
  // Tender twilight arpeggio
  taman_istana: {
    stepMs: 340,
    leadWave: 'sine',
    bassWave: 'triangle',
    leadGain: 0.07,
    bassGain: 0.04,
    leadNotes: [
      64, 67, 71, 74, 72, null, 71, 67,
      64, 67, 71, null, 69, 67, 64, null,
      60, 64, 67, 71, 69, null, 67, 64,
      62, 66, 69, null, 64, null, null, null
    ],
    bassNotes: [
      40, null, null, null, 48, null, null, null,
      43, null, null, null, 45, null, null, null,
      48, null, null, null, 45, null, null, null,
      47, null, null, null, 40, null, null, null
    ]
  },
  // Tense low night palace corridor pulse
  koridor_istana: {
    stepMs: 270,
    leadWave: 'triangle',
    bassWave: 'triangle',
    leadGain: 0.05,
    bassGain: 0.055,
    leadNotes: [
      null, null, 64, null, null, 65, 64, null,
      null, null, 62, null, 60, null, 59, null,
      null, null, 64, null, null, 67, 65, null,
      64, null, 62, null, 59, null, null, null
    ],
    bassNotes: [
      40, null, 40, null, 40, null, 43, null,
      41, null, 41, null, 40, null, 38, null,
      40, null, 40, null, 40, null, 43, null,
      41, null, 40, null, 38, null, 40, null
    ]
  },
  // Fast warmup corridor skirmish
  koridor_skirmish: {
    stepMs: 155,
    leadWave: 'square',
    bassWave: 'triangle',
    leadGain: 0.042,
    bassGain: 0.065,
    leadNotes: [
      64, null, 67, 69, 71, null, 69, 67,
      64, null, 67, 71, 72, 71, 69, 67,
      65, null, 69, 72, 74, null, 72, 71,
      69, 67, 65, 64, 63, null, 67, null
    ],
    bassNotes: [
      40, 40, 52, 40, 40, 40, 52, 40,
      43, 43, 55, 43, 43, 43, 55, 43,
      41, 41, 53, 41, 41, 41, 53, 41,
      40, 40, 52, 40, 39, 51, 52, 51
    ]
  },
  // Urgent rhythmic JRPG duel theme
  battle: {
    stepMs: 145,
    leadWave: 'square',
    bassWave: 'triangle',
    leadGain: 0.045,
    bassGain: 0.07,
    leadNotes: [
      69, null, 72, 74, 76, null, 74, 72,
      71, null, 74, 76, 77, 76, 74, 71,
      69, null, 72, 76, 79, null, 77, 76,
      74, 72, 71, 69, 68, null, 71, null
    ],
    bassNotes: [
      45, 45, 57, 45, 45, 45, 57, 45,
      43, 43, 55, 43, 43, 43, 55, 43,
      41, 41, 53, 41, 41, 41, 53, 41,
      40, 40, 52, 40, 40, 52, 56, 52
    ]
  },
  // Phase 2 duel: same theme, faster and a fourth higher for extra intensity
  battle_intense: {
    stepMs: 108,
    leadWave: 'square',
    bassWave: 'triangle',
    leadGain: 0.05,
    bassGain: 0.075,
    leadNotes: [
      74, null, 77, 79, 81, null, 79, 77,
      76, null, 79, 81, 82, 81, 79, 76,
      74, null, 77, 81, 84, null, 82, 81,
      79, 77, 76, 74, 73, null, 76, null
    ],
    bassNotes: [
      45, 45, 57, 45, 45, 45, 57, 45,
      43, 43, 55, 43, 43, 43, 55, 43,
      41, 41, 53, 41, 41, 41, 53, 41,
      40, 40, 52, 40, 40, 52, 56, 52
    ]
  },
  // Phase 3 duel: ferocious relentless dark minor frenzy
  battle_phase3: {
    stepMs: 96,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    leadGain: 0.042,
    bassGain: 0.085,
    leadNotes: [
      76, 77, 81, null, 80, 79, 76, null,
      74, 76, 79, null, 77, 76, 74, 72,
      76, 81, 83, 84, 83, 81, 79, 76,
      77, 76, 74, 72, 71, 69, 68, null
    ],
    bassNotes: [
      45, 57, 45, 57, 44, 56, 44, 56,
      41, 53, 41, 53, 40, 52, 40, 52,
      45, 57, 45, 57, 43, 55, 43, 55,
      41, 53, 40, 52, 40, 52, 56, 52
    ]
  },
  // Lonely misty farewell chords
  ending_a: {
    stepMs: 440,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadGain: 0.06,
    bassGain: 0.045,
    leadNotes: [
      69, null, 71, 72, null, null, 71, 69,
      64, null, null, 67, 69, null, null, null,
      65, null, 67, 69, null, null, 67, 64,
      62, null, 64, null, 64, null, null, null
    ],
    bassNotes: [
      45, null, null, null, 43, null, null, null,
      41, null, null, null, 40, null, null, null,
      41, null, null, null, 43, null, null, null,
      40, null, null, null, 45, null, null, null
    ]
  },
  // Sparse quiet grief piano-like notes
  ending_b: {
    stepMs: 520,
    leadWave: 'sine',
    bassWave: 'sine',
    leadGain: 0.065,
    bassGain: 0.04,
    leadNotes: [
      72, null, null, 71, null, null, 69, null,
      null, 64, null, null, 65, null, null, null,
      69, null, null, 67, null, null, 64, null,
      null, 62, null, null, 64, null, null, null
    ],
    bassNotes: [
      45, null, null, null, null, null, 41, null,
      null, null, 48, null, null, null, 40, null,
      45, null, null, null, null, null, 43, null,
      null, null, 41, null, 40, null, null, null
    ]
  },
  // Fallback metadata slot (handled by dedicated polyphonic reverb scheduler)
  ending_b_requiem: {
    stepMs: 560,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadGain: 0.06,
    bassGain: 0.045,
    leadNotes: [null],
    bassNotes: [null]
  },
  // Warm major-key dawn melody for True Happy Ending
  ending_c: {
    stepMs: 360,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadGain: 0.065,
    bassGain: 0.045,
    leadNotes: [
      60, 64, 67, null, 72, 71, 67, null,
      65, 69, 72, null, 71, 67, 64, null,
      62, 65, 69, null, 67, 71, 74, null,
      72, null, 71, 67, 72, null, null, null
    ],
    bassNotes: [
      48, null, null, null, 55, null, null, null,
      41, null, null, null, 48, null, null, null,
      50, null, null, null, 43, null, null, null,
      48, null, 43, null, 48, null, null, null
    ]
  }
};

// Polyphonic score for Ending B sad requiem: 32 steps @ 560ms (~17.9s loop)
const REQUIEM_CHORDS: readonly (readonly number[] | null)[] = [
  [45, 52, 60, 64], null, null, null, // Am
  [41, 48, 57, 64], null, null, null, // Fmaj7
  [38, 45, 53, 60, 64], null, null, null, // Dm9
  [40, 47, 57, 62, 64], null, null, null, // E7sus4
  [45, 52, 60, 64], null, null, null, // Am
  [43, 50, 59, 64], null, null, null, // G6
  [41, 48, 57, 64], null, null, null, // Fmaj7
  [40, 47, 55, 59], null, null, null  // Em
];

const REQUIEM_MELODY: readonly (number | null)[] = [
  76, null, 72, null, 71, null, 69, null,
  65, null, 69, 72, 71, null, null, null,
  76, null, 79, null, 77, null, 76, 72,
  71, null, 69, null, 64, null, null, null
];

/**
 * Hybrid BGM (MP3 with crossfade & WebAudio synth fallback) & WebAudio SFX engine.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private muted = false;

  private readonly sfxBuffers = new Map<Mp3SfxId, AudioBuffer>();
  private readonly sfxLoading = new Map<Mp3SfxId, Promise<AudioBuffer | null>>();
  private windLoopSource: AudioBufferSourceNode | null = null;
  private windLoopGain: GainNode | null = null;
  private sfxPreloadStarted = false;

  private currentTrack: BgmTrack = 'none';
  private stepIndex = 0;
  private seqTimer: number | null = null;
  private lastBlipTime = 0;
  private scubaDanceTimer: number | null = null;
  private scubaDanceEl: HTMLAudioElement | null = null;
  private scubaDanceEnded = false;
  private scubaDanceActive = false;

  private bgmElements = new Map<Exclude<BgmTrack, 'none'>, HTMLAudioElement>();
  private activeBgmEl: HTMLAudioElement | null = null;
  private activeBgmTargetVol = 0.36;
  private activeFadeInMs = 450;
  private activeBgmOptions: BgmPlayOptions = {};
  private pendingBgmOptions: BgmPlayOptions = {};
  private activeAmbientEl: HTMLAudioElement | null = null;
  private currentAmbient: AmbientTrack = 'none';
  private activeAmbientTargetVol = 0.22;
  private ambientToken = 0;
  private failedAmbientTracks = new Set<Exclude<AmbientTrack, 'none'>>();
  private pendingBgmTrack: Exclude<BgmTrack, 'none'> | null = null;
  private fadingOut = new Map<HTMLAudioElement, number>();
  private fadeTimer: number | null = null;
  private lastFadeTick = 0;
  private playToken = 0;
  private failedTracks = new Set<Exclude<BgmTrack, 'none'>>();
  private backgroundPaused = false;
  private pausedSynthTrack: Exclude<BgmTrack, 'none'> | null = null;
  private bgmVolumeScale = 1;
  private manuallyPaused = false;
  private bgmLoop = true;
  private onBgmEnded: (() => void) | null = null;

  constructor() {
    try {
      this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
      const rawVol = window.localStorage.getItem(BGM_VOL_STORAGE_KEY);
      if (rawVol !== null) {
        const parsed = parseFloat(rawVol);
        if (Number.isFinite(parsed)) {
          this.bgmVolumeScale = Math.max(0, Math.min(1, parsed));
        }
      }
    } catch {
      this.muted = false;
    }
  }

  public get isMuted(): boolean {
    return this.muted;
  }

  public getCurrentTrack(): BgmTrack {
    return this.currentTrack;
  }

  public getCurrentAmbient(): AmbientTrack {
    return this.currentAmbient;
  }

  public setMuted(muted: boolean): boolean {
    if (this.muted !== muted) {
      this.toggleMute();
    }
    return this.muted;
  }

  public getBgmVolumeScale(): number {
    return this.bgmVolumeScale;
  }

  public setBgmVolumeScale(scale: number): void {
    const clamped = Math.max(0, Math.min(1, scale));
    this.bgmVolumeScale = clamped;
    try {
      window.localStorage.setItem(BGM_VOL_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage failures in restricted contexts.
    }

    if (this.currentTrack !== 'none') {
      const customScale = this.activeBgmOptions.volumeScale ?? 1;
      this.activeBgmTargetVol = BGM_VOLUMES[this.currentTrack] * this.bgmVolumeScale * customScale;
    }
    if (this.activeBgmEl) {
      this.activeBgmEl.volume = this.muted ? 0 : this.activeBgmTargetVol;
    }
    if (this.currentAmbient !== 'none') {
      this.activeAmbientTargetVol = AMBIENT_VOLUMES[this.currentAmbient] * this.bgmVolumeScale;
    }
    if (this.activeAmbientEl) {
      this.activeAmbientEl.volume = this.muted ? 0 : this.activeAmbientTargetVol;
    }
    if (this.scubaDanceEl) {
      this.scubaDanceEl.volume = this.muted ? 0 : Math.min(1, 0.44 * this.bgmVolumeScale);
    }
  }

  public setBgmLoop(loop: boolean): void {
    this.bgmLoop = loop;
    if (this.activeBgmEl) {
      this.activeBgmEl.loop = loop;
    }
  }

  public setOnBgmEnded(cb: (() => void) | null): void {
    this.onBgmEnded = cb;
  }

  public unlock(): void {
    if (this.backgroundPaused) {
      return;
    }
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.preloadSfx();
    if (
      this.currentTrack !== 'none' &&
      !this.muted &&
      !this.manuallyPaused &&
      this.activeBgmEl &&
      this.activeBgmEl.paused
    ) {
      this.tryPlayElement(this.activeBgmEl, this.currentTrack, this.playToken);
      this.ensureFadeLoop();
    }
  }

  public pauseForBackground(): void {
    if (this.backgroundPaused) {
      return;
    }
    this.backgroundPaused = true;

    if (this.activeBgmEl && !this.activeBgmEl.paused) {
      this.activeBgmEl.pause();
    }
    if (this.activeAmbientEl && !this.activeAmbientEl.paused) {
      this.activeAmbientEl.pause();
    }
    if (this.scubaDanceEl && !this.scubaDanceEl.paused) {
      this.scubaDanceEl.pause();
    }
    for (const el of this.fadingOut.keys()) {
      if (!el.paused) {
        el.pause();
      }
    }

    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.seqTimer !== null && this.currentTrack !== 'none') {
      this.pausedSynthTrack = this.currentTrack;
      this.stopSynthSequencer();
    } else {
      this.pausedSynthTrack = null;
    }

    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {
        // Ignore suspend failures on restricted browsers.
      });
    }

    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
        navigator.mediaSession.metadata = null;
      } catch {
        // Ignore MediaSession errors in unsupported contexts.
      }
    }
  }

  public resumeFromBackground(): void {
    if (!this.backgroundPaused) {
      return;
    }
    this.backgroundPaused = false;

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore resume failures without user gesture; next interaction unlocks.
      });
    }

    if (this.currentTrack !== 'none' && !this.manuallyPaused) {
      if (this.activeBgmEl) {
        if (!this.muted && this.activeBgmEl.paused) {
          this.tryPlayElement(this.activeBgmEl, this.currentTrack, this.playToken);
        }
        this.ensureFadeLoop();
      } else if (this.pausedSynthTrack === this.currentTrack) {
        this.startSynthFallback(this.currentTrack, false);
      }
    }

    this.pausedSynthTrack = null;

    if (this.fadingOut.size > 0) {
      for (const el of Array.from(this.fadingOut.keys())) {
        el.pause();
        el.volume = 0;
        try {
          el.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata is ready.
        }
        this.fadingOut.delete(el);
        this.releaseBgmElement(el);
      }
    }

    if (this.pendingBgmTrack && !this.manuallyPaused) {
      const next = this.pendingBgmTrack;
      const nextOpts = this.pendingBgmOptions;
      this.pendingBgmTrack = null;
      this.pendingBgmOptions = {};
      this.startBgmTrackNow(next, this.playToken, nextOpts);
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // Ignore storage failures in restricted contexts.
    }

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }

    if (this.activeBgmEl) {
      this.activeBgmEl.muted = this.muted;
      if (!this.muted && this.currentTrack !== 'none') {
        if (this.activeBgmEl.paused) {
          this.tryPlayElement(this.activeBgmEl, this.currentTrack, this.playToken);
        }
        this.ensureFadeLoop();
      }
    }
    if (this.activeAmbientEl) {
      this.activeAmbientEl.muted = this.muted;
      if (!this.muted && this.currentAmbient !== 'none') {
        if (this.activeAmbientEl.paused) {
          this.tryPlayAmbientElement(this.activeAmbientEl, this.currentAmbient, this.ambientToken);
        }
        this.ensureFadeLoop();
      }
    }
    for (const el of this.fadingOut.keys()) {
      el.muted = this.muted;
    }
    if (this.scubaDanceEl) {
      this.scubaDanceEl.muted = this.muted;
      this.scubaDanceEl.volume = this.muted ? 0 : Math.min(1, 0.44 * this.bgmVolumeScale);
    }

    return this.muted;
  }

  public playBgm(track: BgmTrack, options?: BgmPlayOptions): void {
    if (track === 'none') {
      this.stopBgm();
      return;
    }

    this.manuallyPaused = false;
    const resolvedOptions: BgmPlayOptions = options ?? {};

    if (this.currentTrack === track) {
      if (this.pendingBgmTrack === track) {
        if (options) {
          this.pendingBgmOptions = resolvedOptions;
        }
        return;
      }
      if (this.activeBgmEl) {
        if (options) {
          this.activeBgmOptions = resolvedOptions;
          this.applyBgmPlaybackOptions(this.activeBgmEl, resolvedOptions);
        }
        const customScale = this.activeBgmOptions.volumeScale ?? 1;
        this.activeBgmEl.loop = this.bgmLoop;
        this.activeBgmTargetVol = BGM_VOLUMES[track] * this.bgmVolumeScale * customScale;
        if (!this.muted && this.activeBgmEl.paused) {
          this.tryPlayElement(this.activeBgmEl, track, this.playToken);
          this.ensureFadeLoop();
        }
        return;
      }
      if (this.seqTimer !== null) {
        return;
      }
    }

    const token = ++this.playToken;
    this.stopSynthSequencer();
    this.currentTrack = track;

    const isUrgentTrack =
      track === 'battle' ||
      track === 'battle_intense' ||
      track === 'battle_phase3' ||
      track === 'koridor_skirmish';

    const oldEl = this.activeBgmEl;
    this.pendingBgmTrack = null;
    this.pendingBgmOptions = {};
    this.activeBgmEl = null;
    this.fadingOut.clear();

    if (
      !isUrgentTrack &&
      !this.muted &&
      oldEl &&
      !oldEl.paused &&
      oldEl.volume > 0.01
    ) {
      // Crossfade: fade out previous track (~180ms) while starting the new track immediately
      // inside the current user gesture so Chrome does not block delayed playback.
      this.fadingOut.set(oldEl, 180);
      this.pauseAllOtherBgmElements(oldEl, true);
    } else {
      this.pauseAllOtherBgmElements();
    }

    this.startBgmTrackNow(track, token, resolvedOptions);
  }

  private applyBgmPlaybackOptions(el: HTMLAudioElement, options: BgmPlayOptions): void {
    const rate = options.playbackRate ?? 1;
    el.playbackRate = Math.max(0.5, Math.min(2, rate));
    if ('preservesPitch' in el) {
      el.preservesPitch = options.preservesPitch ?? true;
    }
  }

  private startBgmTrackNow(
    track: Exclude<BgmTrack, 'none'>,
    token: number,
    options: BgmPlayOptions = {}
  ): void {
    if (token !== this.playToken || this.currentTrack !== track) {
      return;
    }

    this.activeBgmOptions = options;

    if (this.failedTracks.has(track)) {
      this.pauseAllOtherBgmElements();
      this.startSynthFallback(track);
      return;
    }

    const el = this.getOrCreateBgmElement(track);
    this.fadingOut.delete(el);
    this.pauseAllOtherBgmElements(el, true);
    el.loop = this.bgmLoop;
    this.applyBgmPlaybackOptions(el, options);
    try {
      el.currentTime = 0;
    } catch {
      // Ignore seek errors before metadata is ready.
    }
    el.volume = 0;
    el.muted = this.muted;

    const customScale = options.volumeScale ?? 1;
    this.activeBgmEl = el;
    this.activeBgmTargetVol = BGM_VOLUMES[track] * this.bgmVolumeScale * customScale;
    this.activeFadeInMs =
      options.fadeInMs ??
      (track === 'battle' ||
      track === 'battle_intense' ||
      track === 'battle_phase3' ||
      track === 'koridor_skirmish'
        ? 120
        : 320);

    this.ensureFadeLoop();
    this.tryPlayElement(el, track, token);
  }

  private pauseAllOtherBgmElements(
    except?: HTMLAudioElement | null,
    preserveFading = false
  ): void {
    for (const el of Array.from(this.bgmElements.values())) {
      if (el === except) {
        continue;
      }
      if (preserveFading && this.fadingOut.has(el)) {
        continue;
      }
      this.releaseBgmElement(el);
    }
  }

  private releaseBgmElement(el: HTMLAudioElement): void {
    if (el === this.activeBgmEl || el === this.activeAmbientEl || this.fadingOut.has(el)) {
      return;
    }
    el.volume = 0;
    if (!el.paused) {
      el.pause();
    }
    try {
      el.currentTime = 0;
    } catch {
      // Ignore seek errors before metadata is ready.
    }
    for (const [trackKey, cachedEl] of this.bgmElements.entries()) {
      if (cachedEl === el) {
        this.bgmElements.delete(trackKey);
        break;
      }
    }
    try {
      el.removeAttribute('src');
      el.load();
    } catch {
      // Ignore unload errors on restricted browsers.
    }
  }

  public playAmbient(_track: AmbientTrack): void {
    // Ambient tracks are disabled so BGM plays cleanly without background overlap.
    this.stopAmbient();
  }

  public stopAmbient(): void {
    this.ambientToken++;
    if (this.activeAmbientEl) {
      const el = this.activeAmbientEl;
      this.activeAmbientEl = null;
      if (el.paused || el.volume <= 0.005) {
        el.pause();
        el.volume = 0;
      } else {
        this.fadingOut.set(el, 550);
        this.ensureFadeLoop();
      }
    }
    this.currentAmbient = 'none';
  }

  public pauseBgm(): void {
    if (this.currentTrack === 'none') {
      return;
    }
    this.manuallyPaused = true;
    if (this.activeBgmEl && !this.activeBgmEl.paused) {
      this.activeBgmEl.pause();
    }
    if (this.seqTimer !== null) {
      this.pausedSynthTrack = this.currentTrack;
      this.stopSynthSequencer();
    }
  }

  public resumeBgm(): void {
    if (this.currentTrack === 'none') {
      return;
    }
    this.manuallyPaused = false;
    if (this.activeBgmEl) {
      this.activeBgmEl.muted = this.muted;
      this.activeBgmEl.loop = this.bgmLoop;
      this.activeBgmTargetVol = BGM_VOLUMES[this.currentTrack] * this.bgmVolumeScale;
      if (!this.muted && this.activeBgmEl.paused) {
        this.tryPlayElement(this.activeBgmEl, this.currentTrack, this.playToken);
        this.ensureFadeLoop();
      }
      return;
    }
    if (this.pausedSynthTrack === this.currentTrack || this.failedTracks.has(this.currentTrack)) {
      this.pausedSynthTrack = null;
      this.startSynthFallback(this.currentTrack, false);
    }
  }

  public seekBgm(seconds: number): void {
    if (!this.activeBgmEl) {
      return;
    }
    const dur = this.activeBgmEl.duration;
    if (!Number.isFinite(dur) || dur <= 0) {
      return;
    }
    try {
      this.activeBgmEl.currentTime = Math.max(0, Math.min(dur - 0.05, seconds));
    } catch {
      // Ignore seek errors before metadata is ready.
    }
  }

  public getBgmPlaybackInfo(): BgmPlaybackInfo {
    if (this.activeBgmEl) {
      const duration = Number.isFinite(this.activeBgmEl.duration) ? this.activeBgmEl.duration : 0;
      const currentTime = Number.isFinite(this.activeBgmEl.currentTime)
        ? this.activeBgmEl.currentTime
        : 0;
      const isPlaying = !this.activeBgmEl.paused && !this.muted && !this.manuallyPaused;
      return {
        track: this.currentTrack,
        isPlaying,
        isPaused: this.activeBgmEl.paused || this.manuallyPaused,
        currentTime,
        duration,
        isSynthFallback: false
      };
    }

    const isSynthFallback = this.currentTrack !== 'none' && this.failedTracks.has(this.currentTrack);
    const isPlaying = this.seqTimer !== null && !this.muted && !this.manuallyPaused;
    return {
      track: this.currentTrack,
      isPlaying,
      isPaused: this.currentTrack !== 'none' && !isPlaying,
      currentTime: 0,
      duration: 0,
      isSynthFallback
    };
  }

  public stopBgm(): void {
    this.playToken++;
    this.pendingBgmTrack = null;
    this.manuallyPaused = false;
    this.stopSynthSequencer();

    if (this.activeBgmEl) {
      const el = this.activeBgmEl;
      this.activeBgmEl = null;
      if (el.paused || el.volume <= 0.005) {
        el.pause();
        el.volume = 0;
        try {
          el.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata is ready.
        }
      } else {
        this.fadingOut.set(el, 200);
        this.ensureFadeLoop();
      }
    }

    this.currentTrack = 'none';
  }

  private getOrCreateBgmElement(track: Exclude<BgmTrack, 'none'>): HTMLAudioElement {
    const existing = this.bgmElements.get(track);
    if (existing) {
      return existing;
    }

    const el = new Audio(BGM_URLS[track]);
    el.loop = this.bgmLoop;
    el.preload = 'auto';
    el.volume = 0;
    el.muted = this.muted;

    el.addEventListener('ended', () => {
      if (!this.bgmLoop && this.activeBgmEl === el && this.currentTrack === track) {
        this.onBgmEnded?.();
      }
    });

    el.addEventListener('error', () => {
      if (!el.getAttribute('src')) {
        return;
      }
      this.failedTracks.add(track);
      this.fadingOut.delete(el);
      if (this.currentTrack === track && this.activeBgmEl === el) {
        this.activeBgmEl = null;
        this.startSynthFallback(track);
      }
    });

    this.bgmElements.set(track, el);
    return el;
  }

  private tryPlayElement(
    el: HTMLAudioElement,
    track: Exclude<BgmTrack, 'none'>,
    token: number
  ): void {
    if (
      this.backgroundPaused ||
      this.manuallyPaused ||
      token !== this.playToken ||
      this.currentTrack !== track ||
      this.activeBgmEl !== el
    ) {
      return;
    }
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (
            token !== this.playToken ||
            this.currentTrack !== track ||
            this.activeBgmEl !== el ||
            this.backgroundPaused ||
            this.manuallyPaused
          ) {
            el.pause();
            el.volume = 0;
          }
        })
        .catch((err: unknown) => {
          if (token !== this.playToken || this.currentTrack !== track || this.activeBgmEl !== el) {
            return;
          }
          const name = err instanceof Error ? err.name : '';
          if (name === 'NotAllowedError' || name === 'AbortError') {
            return;
          }
          this.failedTracks.add(track);
          this.activeBgmEl = null;
          this.startSynthFallback(track);
        });
    }
  }

  private tryPlayAmbientElement(
    el: HTMLAudioElement,
    track: Exclude<AmbientTrack, 'none'>,
    token: number
  ): void {
    if (this.backgroundPaused) {
      return;
    }
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        if (token !== this.ambientToken || this.currentAmbient !== track || this.activeAmbientEl !== el) {
          return;
        }
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'AbortError') {
          return;
        }
        this.failedAmbientTracks.add(track);
        this.activeAmbientEl = null;
      });
    }
  }

  private ensureFadeLoop(): void {
    if (this.fadeTimer !== null) {
      return;
    }
    this.lastFadeTick = performance.now();
    this.fadeTimer = window.setInterval(() => {
      const now = performance.now();
      const dtMs = Math.max(1, now - this.lastFadeTick);
      this.lastFadeTick = now;

      let activeDone = true;
      if (this.activeBgmEl) {
        const target = this.muted ? 0 : this.activeBgmTargetVol;
        const current = this.activeBgmEl.volume;
        const diff = target - current;
        if (Math.abs(diff) <= 0.005) {
          this.activeBgmEl.volume = target;
        } else {
          const step = (this.activeBgmTargetVol * dtMs) / Math.max(1, this.activeFadeInMs);
          const next = diff > 0 ? Math.min(target, current + step) : Math.max(target, current - step);
          this.activeBgmEl.volume = Math.max(0, Math.min(1, next));
          activeDone = false;
        }
      }

      if (this.activeAmbientEl) {
        const target = this.muted ? 0 : this.activeAmbientTargetVol;
        const current = this.activeAmbientEl.volume;
        const diff = target - current;
        if (Math.abs(diff) <= 0.004) {
          this.activeAmbientEl.volume = target;
        } else {
          const step = (this.activeAmbientTargetVol * dtMs) / 750;
          const next = diff > 0 ? Math.min(target, current + step) : Math.max(target, current - step);
          this.activeAmbientEl.volume = Math.max(0, Math.min(1, next));
          activeDone = false;
        }
      }

      for (const [el, durationMs] of Array.from(this.fadingOut.entries())) {
        const step = dtMs / Math.max(1, durationMs);
        const next = el.volume - step;
        if (next <= 0.005) {
          el.volume = 0;
          el.pause();
          try {
            el.currentTime = 0;
          } catch {
            // Ignore seek errors before metadata is ready.
          }
          this.fadingOut.delete(el);
          this.releaseBgmElement(el);
        } else {
          el.volume = Math.max(0, Math.min(1, next));
        }
      }

      if (this.fadingOut.size === 0 && this.pendingBgmTrack !== null) {
        const next = this.pendingBgmTrack;
        const nextOpts = this.pendingBgmOptions;
        this.pendingBgmTrack = null;
        this.pendingBgmOptions = {};
        if (!this.backgroundPaused && !this.manuallyPaused) {
          this.startBgmTrackNow(next, this.playToken, nextOpts);
        }
      }

      if (activeDone && this.fadingOut.size === 0 && this.pendingBgmTrack === null && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 30);
  }

  private stopSynthSequencer(): void {
    if (this.seqTimer !== null) {
      window.clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
  }

  private startSynthFallback(track: Exclude<BgmTrack, 'none'>, resetStep = true): void {
    this.stopSynthSequencer();
    const data = TRACKS[track];
    if (resetStep) {
      this.stepIndex = 0;
    }

    if (track === 'ending_b_requiem') {
      const tickRequiem = (): void => {
        if (this.currentTrack !== track) {
          return;
        }
        const ctx = this.ensureContext();
        if (!ctx || ctx.state !== 'running' || this.muted) {
          this.stepIndex = (this.stepIndex + 1) % REQUIEM_MELODY.length;
          return;
        }

        const idx = this.stepIndex % REQUIEM_MELODY.length;
        const chord = REQUIEM_CHORDS[idx];
        const melMidi = REQUIEM_MELODY[idx];

        if (chord) {
          for (const midi of chord) {
            this.playPadVoice(midiToFreq(midi), 2.5, 0.024);
          }
        }
        if (melMidi !== null) {
          this.playPianoNote(midiToFreq(melMidi), 1.85, 0.065);
        }

        this.stepIndex = (this.stepIndex + 1) % REQUIEM_MELODY.length;
      };

      tickRequiem();
      this.seqTimer = window.setInterval(tickRequiem, data.stepMs);
      return;
    }

    const tick = (): void => {
      if (this.currentTrack !== track) {
        return;
      }
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running' || this.muted) {
        this.stepIndex = (this.stepIndex + 1) % data.leadNotes.length;
        return;
      }

      const idx = this.stepIndex % data.leadNotes.length;
      const leadMidi = data.leadNotes[idx];
      const bassMidi = data.bassNotes[idx];
      const dur = (data.stepMs / 1000) * 0.9;

      if (leadMidi !== null) {
        this.playTone(midiToFreq(leadMidi), dur, data.leadWave, data.leadGain);
      }
      if (bassMidi !== null) {
        this.playTone(midiToFreq(bassMidi), dur * 1.15, data.bassWave, data.bassGain);
      }

      this.stepIndex = (this.stepIndex + 1) % data.leadNotes.length;
    };

    tick();
    this.seqTimer = window.setInterval(tick, data.stepMs);
  }

  public playTextBlip(voice: VoicePitch = 'npc'): void {
    const now = performance.now();
    if (now - this.lastBlipTime < 45) {
      return;
    }
    this.lastBlipTime = now;

    const baseFreq =
      voice === 'surni'
        ? 590
        : voice === 'asep'
          ? 340
          : voice === 'raphael'
            ? 235
            : voice === 'narrator'
              ? 430
              : 310;
    const jitter = (Math.random() - 0.5) * 28;
    this.playTone(baseFreq + jitter, 0.045, voice === 'raphael' ? 'triangle' : 'sine', 0.032);
  }

  /** Dramatic bass-drop + sparkle chime right as scuba.mp3 hits. */
  public playScubaDrop(): void {
    this.playFreqSweep(150, 38, 0.32, 'triangle', 0.16, 0);
    this.playTone(783.99, 0.08, 'triangle', 0.05, 0.02);
    this.playTone(1174.66, 0.09, 'sine', 0.045, 0.07);
    this.playTone(1567.98, 0.13, 'sine', 0.038, 0.12);
  }

  /** Classic comedic vinyl record-scratch stop when the dance cuts to cooldown. */
  public playRecordScratch(): void {
    this.playBandpassNoiseSweep(3400, 520, 0.24, 0.16);
    this.playFreqSweep(1180, 210, 0.22, 'sawtooth', 0.065, 0);
    this.playFreqSweep(420, 140, 0.14, 'triangle', 0.06, 0.08);
  }

  /** Plays scuba.mp3 (single full play, synced to ~130 BPM) with synth fallback. */
  public playScubaDanceLoop(): void {
    this.stopScubaDanceLoop(false);
    this.scubaDanceActive = true;
    this.scubaDanceEnded = false;

    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Ignore resume errors on restricted browsers.
      });
    }

    this.playScubaDrop();

    try {
      const el = this.scubaDanceEl ?? new Audio(bgmScuba);
      this.scubaDanceEl = el;
      el.loop = false;
      el.currentTime = 0;
      el.muted = this.muted;
      el.volume = this.muted ? 0 : Math.min(1, 0.44 * this.bgmVolumeScale);
      el.onended = () => {
        this.scubaDanceEnded = true;
        this.scubaDanceActive = false;
      };
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (this.scubaDanceActive) {
            this.startScubaSynthFallback();
          }
        });
      }
    } catch {
      this.startScubaSynthFallback();
    }
  }

  private startScubaSynthFallback(): void {
    if (this.scubaDanceTimer !== null) {
      return;
    }
    const bassNotes = [130.81, 98.0];
    const arpNotes = [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 880.0, 659.25];
    this.scubaDanceTimer = window.setInterval(() => {
      this.playFreqSweep(128, 52, 0.1, 'triangle', 0.075, 0);
      this.playFreqSweep(128, 52, 0.1, 'triangle', 0.065, 0.4615);
      this.playTone(bassNotes[0], 0.1, 'triangle', 0.05, 0);
      this.playTone(bassNotes[1], 0.1, 'triangle', 0.045, 0.4615);
      for (let step = 0; step < 8; step++) {
        this.playTone(
          arpNotes[step],
          0.07,
          'sine',
          step % 2 === 0 ? 0.024 : 0.019,
          step * 0.11538
        );
      }
    }, 923);
  }

  public getScubaDanceProgress(): {
    currentTime: number;
    duration: number;
    ended: boolean;
    isPlaying: boolean;
  } {
    const el = this.scubaDanceEl;
    if (!el) {
      return { currentTime: 0, duration: 0, ended: this.scubaDanceEnded, isPlaying: false };
    }
    const duration = Number.isFinite(el.duration) ? el.duration : 0;
    const isPlaying = !el.paused && !el.ended && el.readyState >= 2;
    return {
      currentTime: el.currentTime || 0,
      duration,
      ended: this.scubaDanceEnded || el.ended,
      isPlaying
    };
  }

  public stopScubaDanceLoop(withScratch = false): void {
    const wasActive = this.scubaDanceActive || this.scubaDanceTimer !== null;
    this.scubaDanceActive = false;

    if (this.scubaDanceTimer !== null) {
      window.clearInterval(this.scubaDanceTimer);
      this.scubaDanceTimer = null;
    }
    if (this.scubaDanceEl) {
      this.scubaDanceEl.onended = null;
      if (!this.scubaDanceEl.paused) {
        this.scubaDanceEl.pause();
      }
      try {
        this.scubaDanceEl.currentTime = 0;
      } catch {
        // Ignore seek errors on unloaded media.
      }
    }
    if (withScratch && wasActive) {
      this.playRecordScratch();
    }
  }

  public playUiClick(): void {
    this.playTone(540, 0.055, 'triangle', 0.06);
  }

  public playChoiceConfirm(): void {
    this.playTone(523.25, 0.07, 'triangle', 0.065, 0);
    this.playTone(659.25, 0.11, 'triangle', 0.065, 0.055);
  }

  public playPortalStep(): void {
    this.playTone(290, 0.08, 'sine', 0.04, 0);
    this.playTone(390, 0.1, 'sine', 0.035, 0.06);
  }

  public playFootstep(surface: 'stone' | 'garden' | 'hall'): void {
    const cutoff = surface === 'garden' ? 480 : surface === 'hall' ? 860 : 680;
    const gain = surface === 'hall' ? 0.042 : 0.036;
    const pitch = surface === 'hall' ? 125 : surface === 'garden' ? 85 : 105;
    this.playNoiseBurst(0.045, cutoff + Math.random() * 90, gain);
    this.playTone(pitch + Math.random() * 16, 0.038, 'sine', gain * 0.65);
  }

  public playSwordClash(): void {
    this.playNoiseBurst(0.085, 2200, 0.14);
    this.playMetallicRing([1140, 1780, 2640], 0.16, 0.048);
    this.playFreqSweep(180, 62, 0.09, 'triangle', 0.075);
  }

  public playParryDeflect(): void {
    // Resonant steel CLANG-SHING with reverb ring + crisp low-end thump
    this.playMp3Sfx('parry_clang', () => {
      this.playNoiseBurst(0.09, 2800, 0.15);
      this.playMetallicRing([1480, 2210, 3120], 0.28, 0.055, true);
      this.playFreqSweep(150, 55, 0.14, 'sine', 0.12);
    }, { gain: 0.68, pitchJitter: 0.03, volumeJitter: 0.06 });
  }

  public playDashWhoosh(): void {
    this.playMp3Sfx('dash_whoosh', () => {
      this.playBandpassNoiseSweep(1650, 460, 0.14, 0.085);
      this.playFreqSweep(220, 90, 0.08, 'sine', 0.045);
    }, { gain: 0.58, pitchJitter: 0.07, volumeJitter: 0.1 });
  }

  public playSwordDraw(): void {
    this.playBandpassNoiseSweep(1800, 3800, 0.16, 0.085);
    this.playFreqSweep(900, 2200, 0.15, 'triangle', 0.058);
    this.playMetallicRing([1760, 2640], 0.22, 0.04, true);
  }

  public playSlash(step = 1): void {
    const heavy = step >= 3;
    this.playMp3Sfx('golok_slash', () => {
      this.playBandpassNoiseSweep(heavy ? 1800 : 2800, heavy ? 420 : 880, heavy ? 0.12 : 0.085, heavy ? 0.13 : 0.1);
      this.playFreqSweep(heavy ? 540 : 820 + step * 90, heavy ? 140 : 240, heavy ? 0.11 : 0.08, 'triangle', 0.055);
    }, { gain: 0.62, pitchJitter: 0.06, volumeJitter: 0.1 });
  }

  public playHeavyImpact(): void {
    this.playNoiseBurst(0.16, 380, 0.17);
    this.playFreqSweep(150, 38, 0.24, 'triangle', 0.16);
    this.playFreqSweep(110, 48, 0.14, 'sawtooth', 0.045);
  }

  public playHelmetClang(): void {
    this.playNoiseBurst(0.11, 2400, 0.12);
    this.playMetallicRing([880, 1340, 1980], 0.3, 0.065, true);
    // Scattered shard pings
    this.playTone(2320, 0.12, 'sine', 0.04, 0.06);
    this.playTone(2960, 0.1, 'sine', 0.032, 0.13);
    this.playTone(1860, 0.11, 'triangle', 0.03, 0.19);
  }

  public playCutInDrop(): void {
    this.playFreqSweep(125, 32, 0.42, 'triangle', 0.17);
    this.playBandpassNoiseSweep(1200, 3400, 0.22, 0.09);
    this.playMetallicRing([1320, 1980], 0.35, 0.045, true);
  }

  public playTelegraphGlint(intense = false): void {
    if (intense) {
      this.playTone(1320, 0.06, 'triangle', 0.065, 0);
      this.playTone(1760, 0.11, 'sine', 0.07, 0.045);
    } else {
      this.playTone(1046.5, 0.06, 'triangle', 0.06, 0);
      this.playTone(1567.98, 0.11, 'sine', 0.065, 0.045);
    }
  }

  public playQtePrompt(): void {
    this.playTone(660, 0.07, 'triangle', 0.075, 0);
    this.playTone(990, 0.12, 'triangle', 0.085, 0.06);
  }

  public playQteSuccess(): void {
    this.playTone(587.33, 0.07, 'triangle', 0.08, 0);
    this.playTone(880, 0.09, 'triangle', 0.085, 0.05);
    this.playTone(1174.66, 0.16, 'sine', 0.08, 0.1);
  }

  public playQteMiss(): void {
    this.playTone(240, 0.12, 'sawtooth', 0.065, 0);
    this.playTone(165, 0.2, 'sawtooth', 0.07, 0.09);
  }

  public playWeddingBell(): void {
    // Deep resonant additive bell chime
    const partials: [number, number, number][] = [
      [392.0, 2.2, 0.09],
      [784.0, 1.7, 0.05],
      [1188.0, 1.2, 0.03]
    ];
    for (const [freq, dur, gain] of partials) {
      this.playTone(freq, dur, 'sine', gain, 0);
    }
  }

  public playHeartbeat(): void {
    // Muffled deep double thump for 1 HP critical Phase 3 survival
    this.playFreqSweep(58, 36, 0.13, 'sine', 0.13, 0);
    this.playFreqSweep(52, 34, 0.15, 'sine', 0.11, 0.18);
  }

  public playSwordPickup(): void {
    // Metallic floor scrape + rising blade draw + ominous low drone
    this.playNoiseBurst(0.14, 2400, 0.09);
    this.playFreqSweep(280, 820, 0.22, 'triangle', 0.065, 0.03);
    this.playTone(95, 0.45, 'triangle', 0.075, 0.04);
  }

  public playFinalClashPrompt(): void {
    // Dramatic slow-mo bass drop + resonant high chime through reverb
    this.playFreqSweep(140, 42, 0.48, 'triangle', 0.15, 0);
    this.playPianoNote(1046.5, 1.35, 0.075);
    this.playPianoNote(1567.98, 1.15, 0.045);
  }

  public playMutualKillImpact(): void {
    // Massive steel-pierce clash + heavy sub-bass boom + soft high tinnitus fade
    this.playSwordClash();
    this.playHeavyImpact();
    this.playFreqSweep(110, 32, 0.65, 'triangle', 0.17, 0);
    this.playTone(1760, 1.4, 'sine', 0.025, 0.06);
  }

  // ------------------------------------------------------------------ MP3 one-shot SFX

  /** Decode all cinematic & battle one-shot SFX into WebAudio buffers (idempotent). */
  public preloadSfx(): void {
    if (this.sfxPreloadStarted) {
      return;
    }
    this.sfxPreloadStarted = true;
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    for (const id of Object.keys(SFX_URLS) as Mp3SfxId[]) {
      void this.loadSfxBuffer(id);
    }
  }

  private loadSfxBuffer(id: Mp3SfxId): Promise<AudioBuffer | null> {
    const cached = this.sfxBuffers.get(id);
    if (cached) {
      return Promise.resolve(cached);
    }
    const inflight = this.sfxLoading.get(id);
    if (inflight) {
      return inflight;
    }
    const ctx = this.ensureContext();
    if (!ctx) {
      return Promise.resolve(null);
    }
    const promise = fetch(SFX_URLS[id])
      .then((res) => {
        if (!res.ok) {
          throw new Error(`SFX fetch failed: ${res.status}`);
        }
        return res.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        this.sfxBuffers.set(id, buffer);
        return buffer;
      })
      .catch(() => null)
      .finally(() => {
        this.sfxLoading.delete(id);
      });
    this.sfxLoading.set(id, promise);
    return promise;
  }

  private playMp3Sfx(
    id: Mp3SfxId,
    fallback: () => void,
    opts: { gain?: number; pitchJitter?: number; volumeJitter?: number } = {}
  ): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    const buffer = this.sfxBuffers.get(id);
    if (!ctx || !this.masterGain || ctx.state !== 'running' || !buffer) {
      // Buffer not decoded yet (or unavailable): synth fallback keeps timing intact.
      if (!this.sfxBuffers.has(id)) {
        void this.loadSfxBuffer(id);
      }
      fallback();
      return;
    }

    const pitchJitter = opts.pitchJitter ?? 0.04;
    const volumeJitter = opts.volumeJitter ?? 0.08;
    const baseGain = opts.gain ?? 0.7;
    const rate = 1 + (Math.random() * 2 - 1) * pitchJitter;
    const volume = baseGain * (1 + (Math.random() * 2 - 1) * volumeJitter);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = Math.max(0.5, Math.min(2, rate));

    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume));

    src.connect(gain);
    gain.connect(this.masterGain);
    src.onended = () => {
      try {
        gain.disconnect();
      } catch {
        // Ignore disconnect errors on already-released nodes.
      }
    };
    src.start(ctx.currentTime);
  }

  public playPaperUnroll(): void {
    this.playMp3Sfx('paper_unroll', () => {
      this.playNoiseBurst(0.14, 3200, 0.05);
      this.playBandpassNoiseSweep(2600, 900, 0.16, 0.05);
    }, { gain: 0.6, pitchJitter: 0.05, volumeJitter: 0.1 });
  }

  public playArmorMarch(): void {
    this.playMp3Sfx('armor_march', () => {
      for (let i = 0; i < 4; i++) {
        const delay = i * 0.28;
        this.playNoiseBurst(0.06, 900, 0.05);
        this.playTone(96 - i * 3, 0.09, 'triangle', 0.06, delay);
        this.playMetallicRing([760, 1180], 0.12, 0.025, false);
      }
    }, { gain: 0.62, pitchJitter: 0.035, volumeJitter: 0.07 });
  }

  public playIronShackle(): void {
    this.playMp3Sfx('iron_shackle', () => {
      this.playMetallicRing([880, 1320, 1980], 0.32, 0.07, true);
      this.playNoiseBurst(0.12, 2600, 0.09);
      this.playFreqSweep(180, 60, 0.16, 'triangle', 0.09);
    }, { gain: 0.66, pitchJitter: 0.03, volumeJitter: 0.07 });
  }

  public playDawnBirds(): void {
    this.playMp3Sfx('dawn_birds', () => {
      // Gentle falling bird-like chirps over a soft airy breeze
      const chirps = [2200, 2650, 1980, 2900, 2350];
      chirps.forEach((freq, i) => {
        this.playFreqSweep(freq, freq * 1.18, 0.09, 'sine', 0.03, i * 0.16);
      });
      this.playNoiseBurst(0.5, 1100, 0.02);
    }, { gain: 0.55, pitchJitter: 0.02, volumeJitter: 0.05 });
  }

  /** Chime/sparkle lembut untuk momen ciuman pertama Ending C. */
  public playKissChime(): void {
    this.playMp3Sfx('kiss_chime', () => {
      this.playTone(1568, 0.34, 'sine', 0.05);
      this.playTone(2093, 0.42, 'sine', 0.038, 0.09);
      this.playTone(2637, 0.5, 'sine', 0.026, 0.18);
      this.playMetallicRing([1046, 1568], 0.4, 0.03, true);
    }, { gain: 0.5, pitchJitter: 0.02, volumeJitter: 0.05 });
  }

  /** Ambience angin subuh pelan (loop) selama adegan kiss Ending C. */
  public startDawnWindLoop(): void {
    if (this.windLoopSource) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      return;
    }
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.masterGain);
    const buffer = this.sfxBuffers.get('dawn_wind');
    if (buffer && ctx.state === 'running') {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(gain);
      src.start(ctx.currentTime);
      this.windLoopSource = src;
      this.windLoopGain = gain;
    } else {
      void this.loadSfxBuffer('dawn_wind').then((buf) => {
        if (!buf || this.windLoopSource || ctx.state !== 'running') {
          return;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(gain);
        src.start(ctx.currentTime);
        this.windLoopSource = src;
        this.windLoopGain = gain;
      });
      // Synth fallback: low wind bed dari noise ber-filter lowpass.
      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.4;
      }
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      src.connect(filter);
      filter.connect(gain);
      src.start(ctx.currentTime);
      this.windLoopSource = src;
      this.windLoopGain = gain;
    }
    gain.gain.setTargetAtTime(0.3, ctx.currentTime, 0.6);
  }

  public stopDawnWindLoop(): void {
    const ctx = this.ensureContext();
    const gain = this.windLoopGain;
    const src = this.windLoopSource;
    this.windLoopSource = null;
    this.windLoopGain = null;
    if (!ctx || !gain || !src) {
      return;
    }
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
    window.setTimeout(() => {
      try {
        src.stop();
      } catch {
        // Ignore double-stop on already-finished sources.
      }
      try {
        src.disconnect();
        gain.disconnect();
      } catch {
        // Ignore disconnect errors on already-released nodes.
      }
    }, 2200);
  }

  // ------------------------------------------------------------------ Battle one-shot SFX

  public playGolokSlash(step = 1): void {
    this.playSlash(step);
  }

  public playRaphaelCleave(heavy = false): void {
    this.playMp3Sfx('raphael_cleave', () => {
      this.playBandpassNoiseSweep(heavy ? 1600 : 2100, heavy ? 340 : 520, heavy ? 0.16 : 0.12, heavy ? 0.16 : 0.12);
      this.playFreqSweep(heavy ? 460 : 620, heavy ? 90 : 160, heavy ? 0.16 : 0.12, 'triangle', heavy ? 0.09 : 0.06);
    }, { gain: 0.72, pitchJitter: 0.04, volumeJitter: 0.07 });
  }

  public playParryClang(): void {
    this.playParryDeflect();
  }

  public playBladeHit(heavy = false): void {
    this.playMp3Sfx('blade_hit', () => {
      this.playNoiseBurst(heavy ? 0.12 : 0.08, heavy ? 620 : 1400, heavy ? 0.15 : 0.11);
      this.playFreqSweep(heavy ? 190 : 300, heavy ? 58 : 110, heavy ? 0.16 : 0.1, 'triangle', heavy ? 0.12 : 0.07);
    }, {
      gain: heavy ? 0.72 : 0.64,
      pitchJitter: 0.05,
      volumeJitter: 0.09
    });
  }

  public playSkillBurst(): void {
    this.playMp3Sfx('skill_burst', () => {
      this.playFreqSweep(150, 42, 0.34, 'triangle', 0.15);
      this.playBandpassNoiseSweep(1400, 3600, 0.24, 0.09);
      this.playMetallicRing([1320, 1980, 2640], 0.32, 0.05, true);
    }, { gain: 0.74, pitchJitter: 0.025, volumeJitter: 0.05 });
  }

  public playSpearThrust(): void {
    this.playMp3Sfx('spear_thrust', () => {
      this.playBandpassNoiseSweep(900, 3200, 0.12, 0.1);
      this.playFreqSweep(320, 120, 0.1, 'triangle', 0.07);
    }, { gain: 0.66, pitchJitter: 0.04, volumeJitter: 0.07 });
  }

  public playArmorShatter(): void {
    this.playMp3Sfx('armor_shatter', () => {
      this.playNoiseBurst(0.11, 2400, 0.12);
      this.playMetallicRing([880, 1340, 1980], 0.3, 0.065, true);
      this.playTone(2320, 0.12, 'sine', 0.04, 0.06);
      this.playTone(2960, 0.1, 'sine', 0.032, 0.13);
      this.playTone(1860, 0.11, 'triangle', 0.03, 0.19);
    }, { gain: 0.74, pitchJitter: 0.03, volumeJitter: 0.06 });
  }

  public playWeaponDrop(): void {
    this.playMp3Sfx('weapon_drop', () => {
      this.playNoiseBurst(0.12, 2200, 0.09);
      this.playMetallicRing([760, 1180, 1620], 0.26, 0.05, false);
      this.playFreqSweep(240, 70, 0.18, 'triangle', 0.08);
    }, { gain: 0.66, pitchJitter: 0.045, volumeJitter: 0.08 });
  }

  public playHeavyStomp(): void {
    this.playMp3Sfx('heavy_stomp', () => {
      this.playNoiseBurst(0.16, 380, 0.17);
      this.playFreqSweep(150, 38, 0.24, 'triangle', 0.16);
      this.playFreqSweep(110, 48, 0.14, 'sawtooth', 0.045);
    }, { gain: 0.78, pitchJitter: 0.03, volumeJitter: 0.06 });
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      return this.ctx;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.85;
      master.connect(ctx.destination);

      // Soft warm reverb/echo bus for melodic/pad voices
      const send = ctx.createGain();
      send.gain.value = 0.55;
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.26;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1500;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.38;

      send.connect(delay);
      delay.connect(filter);
      filter.connect(feedback);
      feedback.connect(delay);
      filter.connect(master);

      this.ctx = ctx;
      this.masterGain = master;
      this.reverbSend = send;
      return ctx;
    } catch {
      return null;
    }
  }

  private playPadVoice(freq: number, duration: number, peakGain: number): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') {
      return;
    }

    const start = ctx.currentTime;
    const attack = 0.35;
    const end = start + duration;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 920;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    filter.connect(gain);
    gain.connect(this.masterGain);
    if (this.reverbSend) {
      gain.connect(this.reverbSend);
    }

    const voices: [OscillatorType, number][] = [
      ['sine', -4],
      ['triangle', 4]
    ];
    for (const [type, detune] of voices) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime(detune, start);
      osc.connect(filter);
      osc.start(start);
      osc.stop(end + 0.04);
    }
  }

  private playPianoNote(freq: number, duration: number, peakGain: number): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') {
      return;
    }

    const start = ctx.currentTime;
    const end = start + duration;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    gain.connect(this.masterGain);
    if (this.reverbSend) {
      gain.connect(this.reverbSend);
    }

    // Fundamental triangle + quiet 2nd harmonic sine
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, start);
    osc1.connect(gain);
    osc1.start(start);
    osc1.stop(end + 0.03);

    const osc2 = ctx.createOscillator();
    const h2Gain = ctx.createGain();
    h2Gain.gain.value = 0.28;
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, start);
    osc2.connect(h2Gain);
    h2Gain.connect(gain);
    osc2.start(start);
    osc2.stop(end + 0.03);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    delay = 0
  ): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') {
      return;
    }

    const start = ctx.currentTime + delay;
    const end = start + Math.max(0.02, duration);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.014, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  private playFreqSweep(
    fromFreq: number,
    toFreq: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    delay = 0
  ): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') {
      return;
    }

    const start = ctx.currentTime + delay;
    const end = start + duration;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromFreq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, toFreq), end);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  private playNoiseBurst(duration: number, filterFreq: number, peakGain: number): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') {
      return;
    }

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    const start = ctx.currentTime;
    gain.gain.setValueAtTime(peakGain, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(start);
  }

  private playBandpassNoiseSweep(
    fromFreq: number,
    toFreq: number,
    duration: number,
    peakGain: number
  ): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') {
      return;
    }

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const start = ctx.currentTime;
    const end = start + duration;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(fromFreq, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, toFreq), end);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(start);
  }

  private playMetallicRing(
    partials: readonly number[],
    duration: number,
    peakGain: number,
    useReverb = false
  ): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') {
      return;
    }
    const start = ctx.currentTime;
    const end = start + duration;
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      const level = peakGain * Math.pow(0.75, idx);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(level, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      if (useReverb && this.reverbSend) {
        gain.connect(this.reverbSend);
      }
      osc.start(start);
      osc.stop(end + 0.02);
    });
  }
}
