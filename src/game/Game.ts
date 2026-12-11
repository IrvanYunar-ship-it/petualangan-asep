import { AudioEngine } from '../engine/AudioEngine';
import { Camera } from '../engine/Camera';
import { InputManager } from '../engine/InputManager';
import { Transition } from '../engine/Transition';
import {
  AmbientParticle,
  AmbientTrack,
  BgmTrack,
  CgId,
  EndingId,
  GameMode,
  InteractiveProp,
  LocationDef,
  LocationId,
  NpcEntity,
  PortalDef,
  StoryFlags
} from '../types';
import { AssetManager } from './AssetManager';
import { BattleController, BattleElements } from './BattleController';
import { DialogueElements, DialogueManager } from './DialogueManager';
import {
  BGM_TRACK_ENTRIES,
  BgmTrackId,
  CG_GALLERY_ENTRIES,
  CgGalleryEntry,
  CHARACTER_GALLERY_ENTRIES,
  CharacterGalleryEntry,
  GalleryManager
} from './GalleryManager';
import { LOCATIONS, LOCATION_ORDER } from './locations';
import { PixelRenderer } from './PixelRenderer';
import { Player } from './Player';
import { TitleMenu } from './TitleMenu';
import {
  createInitialFlags,
  EPILOGUE_DATA,
  getNpcDialogue,
  getPropDialogue,
  PROLOG_LINES
} from './storyData';

const ENDINGS_STORAGE_KEY = 'kisah_asep_endings';

export interface GameHudElements {
  appRoot: HTMLElement;
  viewportFrame: HTMLElement;
  locationName: HTMLElement;
  locationTime: HTMLElement;
  locationDots: HTMLElement;
  locationBanner: HTMLElement;
  bannerTime: HTMLElement;
  bannerTitle: HTMLElement;
  sceneFadeCurtain: HTMLElement;
  muteButton: HTMLButtonElement;
  galleryButton: HTMLButtonElement;
  galleryModal: HTMLElement;
  galleryProgress: HTMLElement;
  galleryTabCharacters: HTMLButtonElement;
  galleryTabCgs: HTMLButtonElement;
  galleryTabBgm: HTMLButtonElement;
  galleryCountCharacters: HTMLElement;
  galleryCountCgs: HTMLElement;
  galleryCountBgm: HTMLElement;
  galleryContent: HTMLElement;
  galleryCloseButton: HTMLButtonElement;
  galleryLightbox: HTMLElement;
  galleryLightboxBody: HTMLElement;
  galleryLightboxClose: HTMLButtonElement;
  galleryToast: HTMLElement;
  galleryToastLabel: HTMLElement;
  pauseOverlay: HTMLElement;
  resumeGameButton: HTMLButtonElement;
  titleScreen: HTMLElement;
  titleEndingsPill: HTMLElement;
  startGameButton: HTMLButtonElement;
  titleGalleryButton: HTMLButtonElement;
  titleMusicButton: HTMLButtonElement;
  prologScreen: HTMLElement;
  prologCgImg: HTMLImageElement;
  prologText: HTMLElement;
  prologNextHint: HTMLElement;
  dialogueCgBackdrop: HTMLElement;
  dialogueCgImg: HTMLImageElement;
  epilogueScreen: HTMLElement;
  epilogueBadge: HTMLElement;
  epilogueTitle: HTMLElement;
  epilogueSubtitle: HTMLElement;
  epilogueSummary: HTMLElement;
  otherEndingButton: HTMLButtonElement;
  replayGameButton: HTMLButtonElement;
  dialogue: DialogueElements;
  battle: BattleElements;
}

export class Game {
  private readonly input: InputManager;
  private readonly hud: GameHudElements;
  private readonly assets: AssetManager;
  private readonly audio = new AudioEngine();
  private readonly camera = new Camera();
  private readonly transition = new Transition();
  private readonly renderer: PixelRenderer;
  private readonly player: Player;
  private readonly dialogue: DialogueManager;
  private readonly battle: BattleController;
  private readonly titleMenu: TitleMenu;

  private mode: GameMode = 'title';
  private flags: StoryFlags = createInitialFlags();
  private unlockedEndings = new Set<EndingId>();

  private currentLocation: LocationDef = LOCATIONS.alun_alun;
  private readonly visitedLocations = new Set<LocationId>(['alun_alun']);
  private particles: AmbientParticle[] = [];
  private footDusts: AmbientParticle[] = [];
  private dialogueFocusX: number | null = null;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private isBackgroundPaused = false;
  private isPauseOverlayOpen = false;

  private lastHudLocationId: LocationId | null = null;
  private bannerTimer = 0;
  private dialogueCooldown = 0;
  private isGalleryOpen = false;
  private isLightboxOpen = false;
  private lightboxCgId: CgId | null = null;
  private activeGalleryTab: 'characters' | 'cgs' | 'bgm' = 'characters';
  private readonly gallery = new GalleryManager();
  private bgmPlayerTouched = false;
  private selectedBgmId: BgmTrackId = 'title';
  private bgmAutoNext = false;
  private bgmSeekDragging = false;
  private bgmProgressTimer: number | null = null;
  private bgmUiRefs: {
    eq: HTMLElement;
    playBtn: HTMLButtonElement;
    nowNum: HTMLElement;
    nowTitle: HTMLElement;
    nowScene: HTMLElement;
    seekInput: HTMLInputElement;
    timeCur: HTMLElement;
    timeDur: HTMLElement;
    modeBtn: HTMLButtonElement;
    volBtn: HTMLButtonElement;
    volInput: HTMLInputElement;
    volLabel: HTMLElement;
    rows: Map<BgmTrackId, HTMLButtonElement>;
  } | null = null;
  private toastQueue: string[] = [];
  private toastHideTimer: number | null = null;
  private toastActive = false;
  private duelTriggered = false;
  private readonly onStartPlay?: () => void;

  // Prolog typewriter state
  private prologIndex = 0;
  private prologCharProgress = 0;
  private prologTyping = false;
  private prologLastBlip = -1;

  constructor(
    canvas: HTMLCanvasElement,
    input: InputManager,
    hud: GameHudElements,
    assets: AssetManager,
    onStartPlay?: () => void
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context tidak tersedia.');
    }

    this.input = input;
    this.hud = hud;
    this.assets = assets;
    this.onStartPlay = onStartPlay;
    this.renderer = new PixelRenderer(ctx, assets);
    this.player = new Player(this.currentLocation.spawnX, this.currentLocation.groundY, 'right');

    this.dialogue = new DialogueManager(hud.dialogue, assets, this.audio);
    this.dialogue.setOnPortraitShown((portrait) => {
      const res = this.gallery.unlockCharacterByPortrait(portrait);
      if (res.newlyUnlocked && res.label) {
        this.enqueueGalleryToast(res.label);
      }
    });
    this.dialogue.setOnCgBackdropChange((cg) => {
      if (!cg || cg === 'clear') {
        this.hud.dialogueCgBackdrop.classList.remove('is-visible');
        this.hud.dialogueCgBackdrop.hidden = true;
        this.hud.dialogue.overlay.classList.remove('has-cg-backdrop');
        return;
      }
      this.hud.dialogueCgImg.src = this.assets.getCgUrl(cg);
      this.hud.dialogueCgBackdrop.hidden = false;
      this.hud.dialogueCgBackdrop.classList.remove('is-visible');
      void this.hud.dialogueCgBackdrop.offsetWidth;
      this.hud.dialogueCgBackdrop.classList.add('is-visible');
      this.hud.dialogue.overlay.classList.add('has-cg-backdrop');
      const res = this.gallery.unlockCg(cg);
      if (res.newlyUnlocked && res.label) {
        this.enqueueGalleryToast(res.label);
      }
    });
    this.battle = new BattleController(
      this.dialogue,
      this.camera,
      this.transition,
      this.audio,
      assets,
      hud.battle,
      {
        onEnterCinematic: () => {
          this.setMode('battle');
        },
        onEnterEndingMode: () => {
          this.setMode('ending');
        },
        onEndingComplete: (ending) => {
          this.showEpilogue(ending);
        },
        onDuelActiveChange: (active) => {
          this.hud.viewportFrame.classList.toggle('is-duel-active', active);
          this.hud.appRoot.classList.toggle('is-duel-active', active);
        },
        onCgShown: (cgId) => {
          const res = this.gallery.unlockCg(cgId);
          if (res.newlyUnlocked && res.label) {
            this.enqueueGalleryToast(res.label);
          }
        },
        onReturnToTitle: () => this.replayFromBeginning()
      }
    );

    this.titleMenu = new TitleMenu(
      hud.titleScreen,
      () => this.audio.isMuted,
      () => this.hud.muteButton.click(),
      () => this.audio.playUiClick()
    );

    this.loadUnlockedEndings();
    this.initGallery();
    this.bindUiEvents();
    this.syncMuteButton();
    this.syncTitleEndingsPill();

    this.enterLocation('alun_alun', this.currentLocation.spawnX, 'right', false);
    this.setMode('title');
  }

  public start(): void {
    if (this.rafId !== null || this.isBackgroundPaused || this.isPauseOverlayOpen) {
      return;
    }
    this.lastTimestamp = performance.now();
    const tick = (now: number): void => {
      if (this.isBackgroundPaused || this.isPauseOverlayOpen) {
        this.rafId = null;
        return;
      }
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      this.update(dt);
      this.render();
      this.input.endFrame();

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private shouldShowPauseOverlay(): boolean {
    return (
      this.mode === 'battle' ||
      this.mode === 'explore' ||
      this.mode === 'dialogue' ||
      this.mode === 'ending'
    );
  }

  private pauseForBackground(): void {
    if (this.isBackgroundPaused) {
      return;
    }
    this.isBackgroundPaused = true;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.audio.pauseForBackground();
    this.input.endFrame();

    if (this.shouldShowPauseOverlay()) {
      this.isPauseOverlayOpen = true;
      this.hud.pauseOverlay.hidden = false;
      this.hud.appRoot.classList.add('is-paused');
    }
  }

  private handleReturnFromBackground(): void {
    if (!this.isBackgroundPaused) {
      return;
    }
    this.isBackgroundPaused = false;

    if (this.isPauseOverlayOpen) {
      this.hud.resumeGameButton.focus({ preventScroll: true });
      return;
    }

    this.resumeLoopAndAudio();
  }

  private resumeFromPauseOverlay(): void {
    if (!this.isPauseOverlayOpen) {
      return;
    }
    this.isPauseOverlayOpen = false;
    this.hud.pauseOverlay.hidden = true;
    this.hud.appRoot.classList.remove('is-paused');
    this.resumeLoopAndAudio();
  }

  private resumeLoopAndAudio(): void {
    this.audio.resumeFromBackground();
    this.audio.unlock();
    this.lastTimestamp = performance.now();
    this.start();
  }

  private setMode(nextMode: GameMode): void {
    this.mode = nextMode;
    this.hud.appRoot.dataset.mode = nextMode;
    this.hud.viewportFrame.dataset.mode = nextMode;
    this.hud.viewportFrame.classList.toggle(
      'is-cinematic',
      nextMode === 'battle' || nextMode === 'ending' || nextMode === 'prolog'
    );

    this.hud.titleScreen.hidden = nextMode !== 'title';
    this.hud.prologScreen.hidden = nextMode !== 'prolog';
    this.hud.epilogueScreen.hidden = nextMode !== 'epilogue';
  }

  private bindUiEvents(): void {
    const unlockAudio = (): void => {
      this.audio.unlock();
      if (this.mode === 'title' && !this.isGalleryOpen) {
        this.audio.playBgm('title');
      }
    };

    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', (event: KeyboardEvent) => {
      if (this.isPauseOverlayOpen) {
        if (event.code === 'Space' || event.code === 'Enter' || event.code === 'Escape') {
          event.preventDefault();
          this.resumeFromPauseOverlay();
          this.audio.playUiClick();
        }
        return;
      }

      this.audio.unlock();

      if (event.code === 'Escape' && this.isLightboxOpen) {
        this.closeLightbox();
        return;
      }
      if (event.code === 'Escape' && this.isGalleryOpen) {
        this.setGalleryOpen(false);
        return;
      }
      if (this.isGalleryOpen) {
        if (this.isLightboxOpen && this.lightboxCgId) {
          if (event.code === 'ArrowLeft') {
            event.preventDefault();
            this.stepCgLightbox(-1);
          } else if (event.code === 'ArrowRight') {
            event.preventDefault();
            this.stepCgLightbox(1);
          }
        } else if (!this.isLightboxOpen && this.activeGalleryTab === 'bgm') {
          if (
            event.code === 'Space' &&
            !(document.activeElement instanceof HTMLButtonElement)
          ) {
            event.preventDefault();
            this.toggleSelectedBgmPlay();
          } else if (event.code === 'ArrowDown' || event.code === 'ArrowRight') {
            if (!(document.activeElement instanceof HTMLInputElement)) {
              event.preventDefault();
              this.stepBgmTrack(1);
            }
          } else if (event.code === 'ArrowUp' || event.code === 'ArrowLeft') {
            if (!(document.activeElement instanceof HTMLInputElement)) {
              event.preventDefault();
              this.stepBgmTrack(-1);
            }
          }
        }
        return;
      }

      if (this.mode === 'title') {
        this.audio.playBgm('title');
        if (this.titleMenu.handleKey(event.code)) {
          event.preventDefault();
        }
        return;
      }

      if (this.mode === 'prolog') {
        if (event.code === 'Space' || event.code === 'Enter' || event.code === 'KeyE') {
          event.preventDefault();
          this.advanceProlog();
        }
        return;
      }

      if (this.mode === 'epilogue') {
        if (
          (event.code === 'Enter' || event.code === 'Space') &&
          document.activeElement instanceof HTMLButtonElement
        ) {
          event.preventDefault();
          document.activeElement.click();
        }
        return;
      }

      if (this.battle.handleKey(event.code)) {
        event.preventDefault();
        return;
      }

      if (this.dialogue.isActive && this.dialogue.handleKey(event.code)) {
        event.preventDefault();
      }
    });

    window.addEventListener('keyup', (event: KeyboardEvent) => {
      this.battle.handleKeyUp(event.code);
    });

    this.hud.muteButton.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.toggleMute();
      this.syncMuteButton();
      if (!this.audio.isMuted) {
        this.audio.playUiClick();
        this.syncBgmForCurrentState();
      }
    });

    this.hud.startGameButton.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playChoiceConfirm();
      this.onStartPlay?.();
      this.startProlog();
    });

    this.hud.titleGalleryButton.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.openGalleryOnTab(this.activeGalleryTab === 'bgm' ? 'characters' : this.activeGalleryTab);
    });

    this.hud.titleMusicButton.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.openGalleryOnTab('bgm');
    });

    this.hud.prologScreen.addEventListener('click', () => {
      this.audio.unlock();
      this.advanceProlog();
    });

    this.hud.otherEndingButton.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playChoiceConfirm();
      this.jumpToOtherEnding();
    });

    this.hud.replayGameButton.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playChoiceConfirm();
      this.replayFromBeginning();
    });

    this.hud.resumeGameButton.addEventListener('click', () => {
      this.resumeFromPauseOverlay();
      this.audio.playUiClick();
    });

    this.hud.pauseOverlay.addEventListener('click', (event: MouseEvent) => {
      if (event.target === this.hud.pauseOverlay) {
        this.resumeFromPauseOverlay();
        this.audio.playUiClick();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pauseForBackground();
      } else {
        this.handleReturnFromBackground();
      }
    });
    window.addEventListener('pagehide', () => {
      this.pauseForBackground();
    });
    window.addEventListener('pageshow', () => {
      if (!document.hidden) {
        this.handleReturnFromBackground();
      }
    });
    document.addEventListener('freeze', () => {
      this.pauseForBackground();
    });
  }

  private syncMuteButton(): void {
    const muted = this.audio.isMuted;
    this.hud.muteButton.textContent = muted ? '🔇' : '🔊';
    this.hud.muteButton.setAttribute('aria-pressed', muted ? 'true' : 'false');
    this.titleMenu?.syncSound();
  }

  private syncBgmForCurrentState(): void {
    if (this.mode === 'title' || this.mode === 'prolog') {
      this.audio.playBgm('title');
      this.audio.stopAmbient();
    } else if (this.mode === 'battle' || this.mode === 'ending') {
      this.audio.playBgm(this.battle.getExpectedBgm());
    } else if (this.mode === 'explore' || this.mode === 'dialogue') {
      this.audio.playBgm(this.getLocationBgm(this.currentLocation.id));
      this.audio.playAmbient(this.getLocationAmbient(this.currentLocation.id));
    }
  }

  private getLocationBgm(locationId: LocationId): BgmTrack {
    switch (locationId) {
      case 'alun_alun':
        return 'alun_alun';
      case 'taman_istana':
        return 'taman_istana';
      case 'koridor_istana':
        return 'koridor_istana';
      case 'balairung':
        return 'koridor_istana';
    }
  }

  private getLocationAmbient(locationId: LocationId): AmbientTrack {
    switch (locationId) {
      case 'alun_alun':
        return 'alun_alun';
      case 'taman_istana':
        return 'taman_istana';
      case 'koridor_istana':
        return 'koridor_istana';
      case 'balairung':
        return 'none';
    }
  }

  private resetNpcVisibility(): void {
    for (const loc of Object.values(LOCATIONS)) {
      for (const npc of loc.npcs) {
        npc.hidden = false;
      }
    }
  }

  private startProlog(): void {
    this.flags = createInitialFlags();
    this.resetNpcVisibility();
    this.duelTriggered = false;
    this.visitedLocations.clear();
    this.visitedLocations.add('alun_alun');
    this.battle.reset();
    this.dialogue.close();

    this.prologIndex = 0;
    this.hud.prologCgImg.src = this.assets.getCgUrl('prolog_bayangan');
    this.audio.stopAmbient();
    this.audio.playBgm('title');
    this.setMode('prolog');
    this.showPrologLine(0);
    const cgRes = this.gallery.unlockCg('prolog_bayangan');
    if (cgRes.newlyUnlocked && cgRes.label) {
      this.enqueueGalleryToast(cgRes.label);
    }
  }

  private showPrologLine(index: number): void {
    this.prologIndex = index;
    this.prologCharProgress = 0;
    this.prologTyping = true;
    this.prologLastBlip = -1;
    this.hud.prologText.textContent = '';
    this.hud.prologNextHint.textContent = document.documentElement.classList.contains('is-touch-device')
      ? 'TAP LAYAR UNTUK LANJUT ▾'
      : 'TAP / [SPACE] LANJUT ▾';
  }

  private advanceProlog(): void {
    if (this.transition.isActive) {
      return;
    }

    const line = PROLOG_LINES[this.prologIndex] ?? '';
    if (this.prologTyping) {
      this.prologTyping = false;
      this.prologCharProgress = line.length;
      this.hud.prologText.textContent = line;
      return;
    }

    this.audio.playUiClick();
    if (this.prologIndex + 1 < PROLOG_LINES.length) {
      this.showPrologLine(this.prologIndex + 1);
      return;
    }

    this.transition.start(() => {
      this.enterLocation('alun_alun', LOCATIONS.alun_alun.spawnX, 'right', true);
      this.setMode('explore');
      this.audio.playBgm('alun_alun');
      this.audio.playAmbient('alun_alun');
    });
  }

  private updateProlog(dt: number): void {
    if (!this.prologTyping) {
      return;
    }
    const line = PROLOG_LINES[this.prologIndex] ?? '';
    const prev = Math.floor(this.prologCharProgress);
    this.prologCharProgress = Math.min(line.length, this.prologCharProgress + dt * 36);
    const next = Math.floor(this.prologCharProgress);

    if (next > prev) {
      this.hud.prologText.textContent = line.slice(0, next);
      if (next - this.prologLastBlip >= 3 && line[next - 1] !== ' ') {
        this.prologLastBlip = next;
        this.audio.playTextBlip('asep');
      }
    }

    if (next >= line.length) {
      this.prologTyping = false;
    }
  }

  private update(dt: number): void {
    this.elapsedTime += dt;
    this.transition.update(dt);

    if (this.dialogueCooldown > 0) {
      this.dialogueCooldown = Math.max(0, this.dialogueCooldown - dt);
    }

    if (this.mode === 'title') {
      // Gentle panoramic pan behind the title screen
      const span = Math.max(0, LOCATIONS.alun_alun.worldWidth - 480);
      this.camera.x = (Math.sin(this.elapsedTime * 0.16) * 0.5 + 0.5) * span;
      this.updateParticles(dt);
      return;
    }

    if (this.mode === 'prolog') {
      this.updateProlog(dt);
      return;
    }

    this.dialogue.update(dt);
    this.battle.update(dt, this.input.state);
    this.updateParticles(dt);
    this.updateBanner(dt);

    if (this.mode === 'dialogue' && this.dialogueFocusX !== null) {
      this.camera.focusPoint(this.dialogueFocusX, this.currentLocation.worldWidth, 1.07, dt);
    }

    if (this.mode !== 'explore') {
      this.input.setActionAvailable(false);
      return;
    }

    const locked = this.transition.isActive || this.isGalleryOpen || this.dialogue.isActive;
    const minX = 18;
    const maxX = this.currentLocation.worldWidth - 18;

    this.player.update(this.input.state, dt, minX, maxX, locked);

    if (!locked && this.player.consumeFootstep()) {
      const surface =
        this.currentLocation.id === 'taman_istana'
          ? 'garden'
          : this.currentLocation.id === 'koridor_istana' || this.currentLocation.id === 'balairung'
            ? 'hall'
            : 'stone';
      this.audio.playFootstep(surface);
      const dir = this.player.facing === 'right' ? -1 : 1;
      for (let i = 0; i < 2; i++) {
        this.footDusts.push({
          x: this.player.x + dir * (4 + i * 3),
          y: this.currentLocation.groundY - 2 - i,
          vx: dir * (10 + Math.random() * 12),
          vy: -6 - Math.random() * 8,
          size: 1.5,
          alpha: 0.45,
          phase: 0,
          color: this.currentLocation.id === 'taman_istana' ? '#cbb8a8' : '#d8ccb8'
        });
      }
    }

    this.camera.follow(
      this.player.x,
      this.player.facing,
      this.currentLocation.worldWidth,
      dt
    );

    const nearestNpc = this.findNearestNpc(56);
    const nearestProp = nearestNpc ? null : this.findNearestProp(50);
    const nearestPortal = this.findNearestPortal(28);
    this.input.setActionAvailable(Boolean(nearestNpc || nearestProp || nearestPortal));

    if (!locked) {
      if (this.currentLocation.id === 'balairung' && !this.duelTriggered && this.player.x >= 325) {
        this.triggerBalairungDuel();
        return;
      }

      this.handlePortals(nearestPortal);
      if (this.mode === 'explore') {
        this.handleInteraction(nearestNpc, nearestProp, nearestPortal);
      }
    }
  }

  private render(): void {
    const camOffset = this.camera.getOffset();
    const nearestNpc = this.mode === 'explore' ? this.findNearestNpc(56) : null;
    const nearestProp = this.mode === 'explore' && !nearestNpc ? this.findNearestProp(50) : null;
    const nearestPortal = this.mode === 'explore' ? this.findNearestPortal(28) : null;
    const hidePrompts = this.mode !== 'explore';

    this.hud.sceneFadeCurtain.style.opacity =
      this.transition.alpha > 0.001 ? this.transition.alpha.toFixed(3) : '0';

    this.renderer.render({
      location: this.currentLocation,
      player: this.player,
      cameraX: camOffset.x,
      cameraY: camOffset.y,
      cameraZoom: this.camera.zoom,
      time: this.elapsedTime,
      particles: this.footDusts.length > 0 ? [...this.particles, ...this.footDusts] : this.particles,
      nearestNpc,
      nearestProp,
      inspectedPropIds: this.getInspectedPropIds(),
      nearestPortal,
      transitionAlpha: 0,
      hidePrompts,
      vfx: this.battle.vfx.active ? this.battle.vfx : undefined
    });
  }

  private handlePortals(nearestPortal: PortalDef | null): void {
    for (const portal of this.currentLocation.portals) {
      const insideZone = this.player.x >= portal.xStart && this.player.x <= portal.xEnd;
      if (insideZone) {
        this.attemptPortal(portal);
        return;
      }
    }

    if (nearestPortal && this.dialogueCooldown <= 0 && this.input.state.interactPressed) {
      this.attemptPortal(nearestPortal);
    }
  }

  private attemptPortal(portal: PortalDef): void {
    // Soft narrative gates so key emotional beats aren't accidentally skipped
    if (portal.id === 'to_taman' && !this.flags.spokeToPenjaga) {
      this.player.place(portal.xStart - 16, this.currentLocation.groundY, 'right');
      const guard = this.currentLocation.npcs.find((n) => n.id === 'penjaga_gerbang');
      if (guard) {
        this.startNpcDialogue(guard);
      }
      return;
    }

    if (portal.id === 'to_koridor' && !this.flags.talkedToSurni) {
      this.player.place(portal.xStart - 16, this.currentLocation.groundY, 'left');
      this.setMode('dialogue');
      this.dialogue.start(
        [
          {
            speaker: 'Asep',
            portrait: 'asep_sedih',
            side: 'left',
            voicePitch: 'asep',
            text: '(Putri Surni masih di dekat kolam. Aku temui dia dulu sebelum masuk.)'
          }
        ],
        () => {
          this.dialogueCooldown = 0.22;
          this.setMode('explore');
        }
      );
      return;
    }

    if (portal.id === 'to_balairung' && !this.flags.passedKoridorGuard) {
      this.player.place(portal.xStart - 16, this.currentLocation.groundY, 'right');
      const guard = this.currentLocation.npcs.find((n) => n.id === 'pengawal_malam');
      if (guard) {
        this.startNpcDialogue(guard);
      }
      return;
    }

    this.triggerPortal(portal);
  }

  private handleInteraction(
    nearestNpc: NpcEntity | null,
    nearestProp: InteractiveProp | null,
    nearestPortal: PortalDef | null
  ): void {
    if (this.dialogueCooldown > 0 || !this.input.state.interactPressed || nearestPortal) {
      return;
    }

    if (nearestNpc) {
      if (
        this.currentLocation.id === 'balairung' &&
        (nearestNpc.id === 'panglima_raphael' || nearestNpc.id === 'putri_surni_balairung') &&
        !this.duelTriggered
      ) {
        this.triggerBalairungDuel();
        return;
      }
      this.startNpcDialogue(nearestNpc);
      return;
    }

    if (nearestProp) {
      this.startPropDialogue(nearestProp);
    }
  }

  private startPropDialogue(prop: InteractiveProp): void {
    const lines = getPropDialogue(prop.id, this.flags);
    if (lines.length === 0) {
      return;
    }
    this.player.place(
      this.player.x,
      this.player.y,
      this.player.x <= prop.x ? 'right' : 'left'
    );
    this.dialogueFocusX = (this.player.x + prop.x) * 0.5;
    this.setMode('dialogue');
    this.dialogue.start(lines, () => {
      this.dialogueFocusX = null;
      this.dialogueCooldown = 0.22;
      this.setMode('explore');
    });
  }

  private startNpcDialogue(npc: NpcEntity): void {
    const lines = getNpcDialogue(npc.id, this.flags);
    if (lines.length === 0) {
      return;
    }

    npc.facing = this.player.x <= npc.x ? 'left' : 'right';
    this.player.place(
      this.player.x,
      this.player.y,
      this.player.x <= npc.x ? 'right' : 'left'
    );

    const shouldTriggerKoridorSkirmish =
      npc.id === 'pengawal_malam' && !this.flags.passedKoridorGuard;

    this.dialogueFocusX = (this.player.x + npc.x) * 0.5;
    this.setMode('dialogue');
    this.dialogue.start(lines, () => {
      this.dialogueFocusX = null;
      if (shouldTriggerKoridorSkirmish && !this.flags.passedKoridorGuard) {
        this.battle.startKoridorSkirmish(this.flags, this.player.x, (finalPlayerX) => {
          this.player.place(finalPlayerX, this.currentLocation.groundY, 'right');
          this.camera.snap(finalPlayerX, this.currentLocation.worldWidth);
          this.dialogueCooldown = 0.25;
          this.setMode('explore');
          this.audio.playBgm('koridor_istana');
          this.audio.playAmbient('koridor_istana');
        });
        return;
      }
      if (npc.id === 'putri_surni_taman' && this.flags.talkedToSurni && !npc.hidden) {
        this.audio.playPortalStep();
        this.transition.start(() => {
          npc.hidden = true;
          this.dialogueCooldown = 0.25;
          this.setMode('explore');
        });
        return;
      }
      this.dialogueCooldown = 0.22;
      this.setMode('explore');
    });
  }

  private triggerBalairungDuel(): void {
    this.duelTriggered = true;
    this.battle.startDuel(this.flags, this.player.x);
  }

  private triggerPortal(portal: PortalDef): void {
    this.audio.playPortalStep();
    this.transition.start(() => {
      this.enterLocation(
        portal.targetLocation,
        portal.targetSpawnX,
        portal.targetFacing,
        true
      );
      this.audio.playBgm(this.getLocationBgm(portal.targetLocation));
      this.audio.playAmbient(this.getLocationAmbient(portal.targetLocation));
    });
  }

  private enterLocation(
    locationId: LocationId,
    spawnX: number,
    facing: 'left' | 'right',
    showBanner: boolean
  ): void {
    const nextLocation = LOCATIONS[locationId];
    this.currentLocation = nextLocation;
    this.hud.viewportFrame.dataset.time = nextLocation.timeOfDay;
    this.visitedLocations.add(locationId);

    this.player.place(spawnX, nextLocation.groundY, facing);
    this.camera.snap(spawnX, nextLocation.worldWidth);
    this.particles = this.createParticles(nextLocation);
    this.footDusts = [];
    this.syncHud(nextLocation);

    if (showBanner) {
      this.showLocationBanner(nextLocation);
    }
  }

  private showEpilogue(ending: EndingId): void {
    this.unlockedEndings.add(ending);
    this.saveUnlockedEndings();
    this.syncTitleEndingsPill();

    const info = EPILOGUE_DATA[ending];
    this.hud.epilogueScreen.dataset.ending = ending;
    this.hud.epilogueBadge.textContent = info.badge;
    this.hud.epilogueTitle.textContent = info.title;
    this.hud.epilogueSubtitle.textContent = info.subtitle;
    this.hud.epilogueSummary.textContent = info.summary;

    this.setMode('epilogue');
  }

  private jumpToOtherEnding(): void {
    this.transition.start(() => {
      this.enterLocation('balairung', 415, 'right', false);
      this.duelTriggered = true;
      this.flags.endingDRoute = false;
      this.battle.jumpToFinalChoice(this.flags);
    });
  }

  private replayFromBeginning(): void {
    this.transition.start(() => {
      this.battle.reset();
      this.dialogue.close();
      this.flags = createInitialFlags();
      this.resetNpcVisibility();
      this.duelTriggered = false;
      this.visitedLocations.clear();
      this.visitedLocations.add('alun_alun');
      this.enterLocation('alun_alun', LOCATIONS.alun_alun.spawnX, 'right', false);
      this.setMode('title');
      this.audio.stopAmbient();
      this.audio.playBgm('title');
    });
  }

  private loadUnlockedEndings(): void {
    try {
      const raw = window.localStorage.getItem(ENDINGS_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (
            item === 'ending_a' ||
            item === 'ending_b' ||
            item === 'ending_c' ||
            item === 'ending_d'
          ) {
            this.unlockedEndings.add(item);
          }
        }
      }
      // Retroactively sync ending CGs if player unlocked endings in an earlier session
      if (this.unlockedEndings.has('ending_a')) {
        this.gallery.unlockCg('ending_a');
        this.gallery.unlockCg('ending_a_hug');
      }
      if (this.unlockedEndings.has('ending_b')) {
        this.gallery.unlockCg('ending_b');
      }
      if (this.unlockedEndings.has('ending_c')) {
        this.gallery.unlockCg('ending_c');
      }
      if (this.unlockedEndings.has('ending_d')) {
        this.gallery.unlockCg('ending_d_stomp');
      }
    } catch {
      // Ignore invalid or inaccessible storage.
    }
  }

  private saveUnlockedEndings(): void {
    try {
      window.localStorage.setItem(
        ENDINGS_STORAGE_KEY,
        JSON.stringify(Array.from(this.unlockedEndings))
      );
    } catch {
      // Ignore storage errors.
    }
  }

  private syncTitleEndingsPill(): void {
    if (this.unlockedEndings.size === 0) {
      this.hud.titleEndingsPill.hidden = true;
      return;
    }
    this.hud.titleEndingsPill.textContent = `Ending Terbuka: ${this.unlockedEndings.size} / 4`;
    this.hud.titleEndingsPill.hidden = false;
  }

  private syncHud(location: LocationDef): void {
    if (this.lastHudLocationId !== location.id) {
      this.lastHudLocationId = location.id;
      this.hud.locationName.textContent = location.name;
      this.hud.locationTime.textContent = location.timeLabel;
    }

    const dotElements = this.hud.locationDots.querySelectorAll<HTMLElement>('.dot');
    dotElements.forEach((dot, idx) => {
      const dotLocation = LOCATION_ORDER[idx];
      dot.classList.toggle('is-active', dotLocation === location.id);
      dot.classList.toggle('is-visited', this.visitedLocations.has(dotLocation));
    });
  }

  private showLocationBanner(location: LocationDef): void {
    this.hud.bannerTime.textContent = location.timeLabel.toUpperCase();
    this.hud.bannerTitle.textContent = location.name;
    this.hud.locationBanner.classList.add('is-visible');
    this.bannerTimer = 2.3;
  }

  private updateBanner(dt: number): void {
    if (this.bannerTimer <= 0) {
      return;
    }
    this.bannerTimer -= dt;
    if (this.bannerTimer <= 0) {
      this.bannerTimer = 0;
      this.hud.locationBanner.classList.remove('is-visible');
    }
  }

  private openGalleryOnTab(tab: 'characters' | 'cgs' | 'bgm'): void {
    this.activeGalleryTab = tab;
    this.syncGalleryTabButtons();
    this.setGalleryOpen(true);
  }

  private syncGalleryTabButtons(): void {
    const tab = this.activeGalleryTab;
    this.hud.galleryTabCharacters.classList.toggle('is-active', tab === 'characters');
    this.hud.galleryTabCharacters.setAttribute('aria-selected', tab === 'characters' ? 'true' : 'false');
    this.hud.galleryTabCgs.classList.toggle('is-active', tab === 'cgs');
    this.hud.galleryTabCgs.setAttribute('aria-selected', tab === 'cgs' ? 'true' : 'false');
    this.hud.galleryTabBgm.classList.toggle('is-active', tab === 'bgm');
    this.hud.galleryTabBgm.setAttribute('aria-selected', tab === 'bgm' ? 'true' : 'false');
  }

  private setGalleryOpen(open: boolean): void {
    this.isGalleryOpen = open;
    if (open) {
      this.bgmPlayerTouched = false;
      const cur = this.audio.getCurrentTrack();
      if (cur !== 'none') {
        this.selectedBgmId = cur;
      }
      this.syncGalleryTabButtons();
      this.renderGallery();
      if (this.activeGalleryTab === 'bgm') {
        this.startBgmProgressTimer();
      }
    } else {
      this.stopBgmProgressTimer();
      this.bgmUiRefs = null;
      this.closeLightbox();
      this.audio.setBgmLoop(true);
      this.audio.setOnBgmEnded(null);
      if (this.bgmPlayerTouched) {
        this.bgmPlayerTouched = false;
        this.syncBgmForCurrentState();
      }
    }
    this.hud.galleryModal.hidden = !open;
    this.hud.appRoot.classList.toggle('is-gallery-open', open);
    this.hud.galleryButton.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  private setGalleryTab(tab: 'characters' | 'cgs' | 'bgm'): void {
    if (this.activeGalleryTab === tab) {
      return;
    }
    this.activeGalleryTab = tab;
    this.syncGalleryTabButtons();
    if (tab !== 'bgm') {
      this.stopBgmProgressTimer();
      this.bgmUiRefs = null;
    }
    this.renderGallery();
    if (tab === 'bgm' && this.isGalleryOpen) {
      this.startBgmProgressTimer();
    }
  }

  private renderGallery(): void {
    const counts = this.gallery.getCounts();
    this.hud.galleryProgress.textContent = `${counts.totalUnlocked} / ${counts.totalAll} Terbuka`;
    this.hud.galleryCountCharacters.textContent = `${counts.charactersUnlocked}/${counts.charactersTotal}`;
    this.hud.galleryCountCgs.textContent = `${counts.cgsUnlocked}/${counts.cgsTotal}`;
    this.hud.galleryCountBgm.textContent = `${BGM_TRACK_ENTRIES.length}`;

    this.hud.galleryContent.innerHTML = '';

    if (this.activeGalleryTab === 'bgm') {
      this.renderBgmPlayer();
      return;
    }

    if (this.activeGalleryTab === 'characters') {
      const grid = document.createElement('div');
      grid.className = 'gallery-grid gallery-grid-characters';

      for (const entry of CHARACTER_GALLERY_ENTRIES) {
        const unlocked = this.gallery.isCharacterUnlocked(entry.id);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `gallery-card ${unlocked ? 'is-unlocked' : 'is-locked'}`;
        card.setAttribute('aria-label', unlocked ? `${entry.name} — ${entry.role}` : 'Tokoh Terkunci');

        const thumbWrap = document.createElement('div');
        thumbWrap.className = 'gallery-thumb-wrap';

        if (unlocked) {
          const img = document.createElement('img');
          img.src = this.assets.getPortraitUrl(entry.expressions[0].id);
          img.alt = entry.name;
          img.loading = 'lazy';
          thumbWrap.appendChild(img);

          if (entry.expressions.length > 1) {
            const badge = document.createElement('span');
            badge.className = 'gallery-expr-badge';
            badge.textContent = `${entry.expressions.length} Ekspresi`;
            thumbWrap.appendChild(badge);
          }
        } else {
          const lockBox = document.createElement('div');
          lockBox.className = 'gallery-lock-placeholder';
          lockBox.innerHTML = '<span class="gallery-lock-icon" aria-hidden="true">🔒</span>';
          thumbWrap.appendChild(lockBox);
        }

        const meta = document.createElement('div');
        meta.className = 'gallery-card-meta';
        const name = document.createElement('span');
        name.className = 'gallery-card-name';
        name.textContent = unlocked ? entry.name : '???';
        const sub = document.createElement('span');
        sub.className = 'gallery-card-sub';
        sub.textContent = unlocked ? entry.role : entry.unlockHint;

        meta.append(name, sub);
        card.append(thumbWrap, meta);

        if (unlocked) {
          card.addEventListener('click', () => {
            this.audio.playUiClick();
            this.openCharacterLightbox(entry);
          });
        }

        grid.appendChild(card);
      }

      this.hud.galleryContent.appendChild(grid);
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'gallery-grid gallery-grid-cgs';

    for (const entry of CG_GALLERY_ENTRIES) {
      const unlocked = this.gallery.isCgUnlocked(entry.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `gallery-card gallery-card-cg ${unlocked ? 'is-unlocked' : 'is-locked'}`;
      card.setAttribute('aria-label', unlocked ? entry.title : 'CG Terkunci');

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'gallery-thumb-wrap gallery-thumb-cg';

      if (unlocked) {
        const img = document.createElement('img');
        img.src = this.assets.getCgUrl(entry.id);
        img.alt = entry.title;
        img.loading = 'lazy';
        thumbWrap.appendChild(img);

        const tag = document.createElement('span');
        tag.className = 'gallery-cg-tag';
        tag.textContent = entry.tag;
        thumbWrap.appendChild(tag);
      } else {
        const lockBox = document.createElement('div');
        lockBox.className = 'gallery-lock-placeholder';
        lockBox.innerHTML = '<span class="gallery-lock-icon" aria-hidden="true">🔒</span>';
        thumbWrap.appendChild(lockBox);
      }

      const meta = document.createElement('div');
      meta.className = 'gallery-card-meta';
      const name = document.createElement('span');
      name.className = 'gallery-card-name';
      name.textContent = unlocked ? entry.title : '???';
      const sub = document.createElement('span');
      sub.className = 'gallery-card-sub';
      sub.textContent = unlocked ? entry.tag : entry.unlockHint;

      meta.append(name, sub);
      card.append(thumbWrap, meta);

      if (unlocked) {
        card.addEventListener('click', () => {
          this.audio.playUiClick();
          this.openCgLightbox(entry);
        });
      }

      grid.appendChild(card);
    }

    this.hud.galleryContent.appendChild(grid);
  }

  private openCharacterLightbox(entry: CharacterGalleryEntry): void {
    this.isLightboxOpen = true;
    this.hud.galleryLightboxBody.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'lightbox-character';

    const artSide = document.createElement('div');
    artSide.className = 'lightbox-char-art';
    const img = document.createElement('img');
    img.src = this.assets.getPortraitUrl(entry.expressions[0].id);
    img.alt = `${entry.name} (${entry.expressions[0].label})`;
    artSide.appendChild(img);

    const infoSide = document.createElement('div');
    infoSide.className = 'lightbox-char-info';

    const badge = document.createElement('span');
    badge.className = 'lightbox-badge';
    badge.textContent = entry.metaBadge;

    const title = document.createElement('h3');
    title.id = 'lightbox-title';
    title.className = 'lightbox-title';
    title.textContent = entry.name;

    const role = document.createElement('p');
    role.className = 'lightbox-role';
    role.textContent = entry.role;

    const bio = document.createElement('p');
    bio.className = 'lightbox-bio';
    bio.textContent = entry.bio;

    const quote = document.createElement('blockquote');
    quote.className = 'lightbox-quote';
    quote.textContent = entry.quote;

    infoSide.append(badge, title, role, bio, quote);

    if (entry.expressions.length > 1) {
      const exprWrap = document.createElement('div');
      exprWrap.className = 'lightbox-expressions';
      const exprLabel = document.createElement('span');
      exprLabel.className = 'lightbox-expr-label';
      exprLabel.textContent = 'Ekspresi:';
      exprWrap.appendChild(exprLabel);

      const pills = document.createElement('div');
      pills.className = 'lightbox-expr-pills';

      entry.expressions.forEach((expr, index) => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `lightbox-expr-pill ${index === 0 ? 'is-active' : ''}`;
        pill.textContent = expr.label;
        pill.addEventListener('click', () => {
          this.audio.playUiClick();
          img.src = this.assets.getPortraitUrl(expr.id);
          img.alt = `${entry.name} (${expr.label})`;
          pills.querySelectorAll('.lightbox-expr-pill').forEach((btn) => btn.classList.remove('is-active'));
          pill.classList.add('is-active');
        });
        pills.appendChild(pill);
      });

      exprWrap.appendChild(pills);
      infoSide.appendChild(exprWrap);
    }

    wrap.append(artSide, infoSide);
    this.hud.galleryLightboxBody.appendChild(wrap);
    this.hud.galleryLightbox.hidden = false;
  }

  private openCgLightbox(entry: CgGalleryEntry): void {
    this.isLightboxOpen = true;
    this.lightboxCgId = entry.id;
    this.hud.galleryLightboxBody.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'lightbox-cg';

    const imgWrap = document.createElement('div');
    imgWrap.className = 'lightbox-cg-art';
    const img = document.createElement('img');
    img.src = this.assets.getCgUrl(entry.id);
    img.alt = entry.title;
    imgWrap.appendChild(img);

    const meta = document.createElement('div');
    meta.className = 'lightbox-cg-meta';

    const tag = document.createElement('span');
    tag.className = 'lightbox-badge';
    tag.textContent = entry.tag;

    const title = document.createElement('h3');
    title.id = 'lightbox-title';
    title.className = 'lightbox-title';
    title.textContent = entry.title;

    const caption = document.createElement('p');
    caption.className = 'lightbox-bio';
    caption.textContent = entry.caption;

    meta.append(tag, title, caption);

    const unlockedCgs = CG_GALLERY_ENTRIES.filter((cg) => this.gallery.isCgUnlocked(cg.id));
    if (unlockedCgs.length > 1) {
      const idx = unlockedCgs.findIndex((cg) => cg.id === entry.id);
      const nav = document.createElement('div');
      nav.className = 'lightbox-cg-nav';

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'lightbox-nav-btn';
      prevBtn.textContent = '‹ Sebelumnya';
      prevBtn.addEventListener('click', () => {
        this.audio.playUiClick();
        this.stepCgLightbox(-1);
      });

      const counter = document.createElement('span');
      counter.className = 'lightbox-nav-count';
      counter.textContent = `${idx + 1} / ${unlockedCgs.length}`;

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'lightbox-nav-btn';
      nextBtn.textContent = 'Berikutnya ›';
      nextBtn.addEventListener('click', () => {
        this.audio.playUiClick();
        this.stepCgLightbox(1);
      });

      nav.append(prevBtn, counter, nextBtn);
      meta.appendChild(nav);
    }

    wrap.append(imgWrap, meta);
    this.hud.galleryLightboxBody.appendChild(wrap);
    this.hud.galleryLightbox.hidden = false;
  }

  private stepCgLightbox(delta: number): void {
    const unlockedCgs = CG_GALLERY_ENTRIES.filter((cg) => this.gallery.isCgUnlocked(cg.id));
    if (unlockedCgs.length <= 1 || !this.lightboxCgId) {
      return;
    }
    const idx = unlockedCgs.findIndex((cg) => cg.id === this.lightboxCgId);
    const nextIdx = (Math.max(0, idx) + delta + unlockedCgs.length) % unlockedCgs.length;
    this.openCgLightbox(unlockedCgs[nextIdx]);
  }

  private closeLightbox(): void {
    if (!this.isLightboxOpen) {
      return;
    }
    this.isLightboxOpen = false;
    this.lightboxCgId = null;
    this.hud.galleryLightbox.hidden = true;
    this.hud.galleryLightboxBody.innerHTML = '';
  }

  private formatAudioTime(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return '--:--';
    }
    const total = Math.floor(seconds);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  private renderBgmPlayer(): void {
    const wrap = document.createElement('div');
    wrap.className = 'bgm-player-wrap';

    const deck = document.createElement('div');
    deck.className = 'bgm-player-deck';

    const nowHeader = document.createElement('div');
    nowHeader.className = 'bgm-now-header';

    const eq = document.createElement('div');
    eq.className = 'bgm-eq';
    eq.setAttribute('aria-hidden', 'true');
    eq.innerHTML = '<span></span><span></span><span></span>';

    const nowMeta = document.createElement('div');
    nowMeta.className = 'bgm-now-meta';

    const nowTop = document.createElement('div');
    nowTop.className = 'bgm-now-top';

    const nowNum = document.createElement('span');
    nowNum.className = 'bgm-now-num';
    const nowTitle = document.createElement('strong');
    nowTitle.className = 'bgm-now-title';
    nowTop.append(nowNum, nowTitle);

    const nowScene = document.createElement('span');
    nowScene.className = 'bgm-now-scene';
    nowMeta.append(nowTop, nowScene);

    nowHeader.append(eq, nowMeta);

    const seekRow = document.createElement('div');
    seekRow.className = 'bgm-seek-row';

    const timeCur = document.createElement('span');
    timeCur.className = 'bgm-time';
    timeCur.textContent = '0:00';

    const seekInput = document.createElement('input');
    seekInput.type = 'range';
    seekInput.className = 'bgm-seek';
    seekInput.min = '0';
    seekInput.max = '1000';
    seekInput.value = '0';
    seekInput.setAttribute('aria-label', 'Posisi lagu');

    const timeDur = document.createElement('span');
    timeDur.className = 'bgm-time';
    timeDur.textContent = '--:--';

    seekInput.addEventListener('pointerdown', () => {
      this.bgmSeekDragging = true;
    });
    seekInput.addEventListener('touchstart', () => {
      this.bgmSeekDragging = true;
    }, { passive: true });
    seekInput.addEventListener('input', () => {
      const info = this.audio.getBgmPlaybackInfo();
      if (info.duration > 0) {
        const previewSec = (Number(seekInput.value) / 1000) * info.duration;
        timeCur.textContent = this.formatAudioTime(previewSec);
      }
    });
    const commitSeek = (): void => {
      const info = this.audio.getBgmPlaybackInfo();
      if (info.track === this.selectedBgmId && info.duration > 0) {
        this.audio.seekBgm((Number(seekInput.value) / 1000) * info.duration);
      }
      this.bgmSeekDragging = false;
      this.syncBgmPlayerUi();
    };
    seekInput.addEventListener('change', commitSeek);
    seekInput.addEventListener('pointerup', () => {
      if (this.bgmSeekDragging) {
        commitSeek();
      }
    });

    seekRow.append(timeCur, seekInput, timeDur);

    const controlsRow = document.createElement('div');
    controlsRow.className = 'bgm-controls-row';

    const transport = document.createElement('div');
    transport.className = 'bgm-transport';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'bgm-ctrl-btn';
    prevBtn.title = 'Lagu Sebelumnya';
    prevBtn.setAttribute('aria-label', 'Lagu Sebelumnya');
    prevBtn.textContent = '⏮';
    prevBtn.addEventListener('click', () => {
      this.audio.playUiClick();
      this.stepBgmTrack(-1);
    });

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'bgm-ctrl-btn is-primary';
    playBtn.addEventListener('click', () => {
      this.audio.playUiClick();
      this.toggleSelectedBgmPlay();
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'bgm-ctrl-btn';
    nextBtn.title = 'Lagu Berikutnya';
    nextBtn.setAttribute('aria-label', 'Lagu Berikutnya');
    nextBtn.textContent = '⏭';
    nextBtn.addEventListener('click', () => {
      this.audio.playUiClick();
      this.stepBgmTrack(1);
    });

    const modeBtn = document.createElement('button');
    modeBtn.type = 'button';
    modeBtn.className = 'bgm-ctrl-btn bgm-mode-btn';
    modeBtn.addEventListener('click', () => {
      this.audio.playUiClick();
      this.bgmAutoNext = !this.bgmAutoNext;
      this.audio.setBgmLoop(!this.bgmAutoNext);
      this.audio.setOnBgmEnded(() => {
        if (this.isGalleryOpen && this.bgmAutoNext) {
          this.stepBgmTrack(1);
        }
      });
      this.syncBgmPlayerUi();
    });

    transport.append(prevBtn, playBtn, nextBtn, modeBtn);

    const volWrap = document.createElement('div');
    volWrap.className = 'bgm-volume-wrap';

    const volBtn = document.createElement('button');
    volBtn.type = 'button';
    volBtn.className = 'bgm-ctrl-btn bgm-vol-btn';
    volBtn.setAttribute('aria-label', 'Bisukan atau nyalakan suara');
    volBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.toggleMute();
      this.syncMuteButton();
      if (!this.audio.isMuted) {
        this.audio.playUiClick();
        if (this.bgmPlayerTouched) {
          this.audio.resumeBgm();
        }
      }
      this.syncBgmPlayerUi();
    });

    const volInput = document.createElement('input');
    volInput.type = 'range';
    volInput.className = 'bgm-volume';
    volInput.min = '0';
    volInput.max = '100';
    volInput.value = String(Math.round(this.audio.getBgmVolumeScale() * 100));
    volInput.setAttribute('aria-label', 'Volume BGM');

    const volLabel = document.createElement('span');
    volLabel.className = 'bgm-vol-label';

    volInput.addEventListener('input', () => {
      const pct = Number(volInput.value);
      this.audio.setBgmVolumeScale(pct / 100);
      if (pct > 0 && this.audio.isMuted) {
        this.audio.setMuted(false);
        this.syncMuteButton();
      }
      this.syncBgmPlayerUi();
    });

    volWrap.append(volBtn, volInput, volLabel);
    controlsRow.append(transport, volWrap);
    deck.append(nowHeader, seekRow, controlsRow);

    const list = document.createElement('div');
    list.className = 'bgm-track-list';
    const rows = new Map<BgmTrackId, HTMLButtonElement>();

    for (const entry of BGM_TRACK_ENTRIES) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'bgm-track-item';
      row.dataset.track = entry.id;

      const num = document.createElement('span');
      num.className = 'bgm-track-num';
      num.textContent = entry.number;

      const info = document.createElement('span');
      info.className = 'bgm-track-info';
      const title = document.createElement('span');
      title.className = 'bgm-track-title';
      title.textContent = entry.title;
      const scene = document.createElement('span');
      scene.className = 'bgm-track-scene';
      scene.textContent = `${entry.scene} · ${entry.mood}`;
      info.append(title, scene);

      const state = document.createElement('span');
      state.className = 'bgm-track-state';
      state.setAttribute('aria-hidden', 'true');

      row.append(num, info, state);
      row.addEventListener('click', () => {
        this.audio.unlock();
        if (this.selectedBgmId === entry.id && this.audio.getCurrentTrack() === entry.id) {
          this.toggleSelectedBgmPlay();
        } else {
          this.audio.playUiClick();
          this.playSoundTestTrack(entry.id);
        }
      });

      rows.set(entry.id, row);
      list.appendChild(row);
    }

    wrap.append(deck, list);
    this.hud.galleryContent.appendChild(wrap);

    this.bgmUiRefs = {
      eq,
      playBtn,
      nowNum,
      nowTitle,
      nowScene,
      seekInput,
      timeCur,
      timeDur,
      modeBtn,
      volBtn,
      volInput,
      volLabel,
      rows
    };

    this.syncBgmPlayerUi();
  }

  private playSoundTestTrack(id: BgmTrackId): void {
    this.selectedBgmId = id;
    this.bgmPlayerTouched = true;
    if (this.audio.isMuted) {
      this.audio.setMuted(false);
      this.syncMuteButton();
    }
    this.audio.setBgmLoop(!this.bgmAutoNext);
    this.audio.setOnBgmEnded(() => {
      if (this.isGalleryOpen && this.bgmAutoNext) {
        this.stepBgmTrack(1);
      }
    });
    this.audio.playBgm(id);
    this.syncBgmPlayerUi();
  }

  private toggleSelectedBgmPlay(): void {
    this.bgmPlayerTouched = true;
    if (this.audio.isMuted) {
      this.audio.setMuted(false);
      this.syncMuteButton();
    }
    const info = this.audio.getBgmPlaybackInfo();
    if (info.track !== this.selectedBgmId) {
      this.playSoundTestTrack(this.selectedBgmId);
      return;
    }
    if (info.isPlaying) {
      this.audio.pauseBgm();
    } else {
      this.audio.setBgmLoop(!this.bgmAutoNext);
      this.audio.setOnBgmEnded(() => {
        if (this.isGalleryOpen && this.bgmAutoNext) {
          this.stepBgmTrack(1);
        }
      });
      this.audio.resumeBgm();
    }
    this.syncBgmPlayerUi();
  }

  private stepBgmTrack(delta: number): void {
    const idx = BGM_TRACK_ENTRIES.findIndex((t) => t.id === this.selectedBgmId);
    const nextIdx =
      (Math.max(0, idx) + delta + BGM_TRACK_ENTRIES.length) % BGM_TRACK_ENTRIES.length;
    this.playSoundTestTrack(BGM_TRACK_ENTRIES[nextIdx].id);
    const row = this.bgmUiRefs?.rows.get(BGM_TRACK_ENTRIES[nextIdx].id);
    row?.scrollIntoView({ block: 'nearest' });
  }

  private syncBgmPlayerUi(): void {
    const refs = this.bgmUiRefs;
    if (!refs) {
      return;
    }

    const entry =
      BGM_TRACK_ENTRIES.find((t) => t.id === this.selectedBgmId) ?? BGM_TRACK_ENTRIES[0];
    const info = this.audio.getBgmPlaybackInfo();
    const isCurrentTrack = info.track === entry.id;
    const isPlaying = isCurrentTrack && info.isPlaying;

    refs.nowNum.textContent = `TRACK ${entry.number}`;
    refs.nowTitle.textContent = entry.title;
    refs.nowScene.textContent = info.isSynthFallback && isCurrentTrack
      ? `${entry.scene} · Mode Synth`
      : `${entry.scene} · ${entry.mood}`;
    refs.eq.classList.toggle('is-playing', isPlaying);

    refs.playBtn.textContent = isPlaying ? '⏸ Jeda' : '▶ Putar';
    refs.playBtn.setAttribute('aria-label', isPlaying ? 'Jeda musik' : 'Putar musik');

    refs.modeBtn.textContent = this.bgmAutoNext ? '↷ Lanjut' : '↻ Ulang';
    refs.modeBtn.title = this.bgmAutoNext
      ? 'Otomatis lanjut ke lagu berikutnya'
      : 'Ulangi lagu ini';
    refs.modeBtn.classList.toggle('is-active', this.bgmAutoNext);

    const volPct = Math.round(this.audio.getBgmVolumeScale() * 100);
    refs.volBtn.textContent = this.audio.isMuted || volPct === 0 ? '🔇' : '🔊';
    refs.volInput.value = String(volPct);
    refs.volLabel.textContent = `${volPct}%`;

    const canSeek = isCurrentTrack && info.duration > 0 && !info.isSynthFallback;
    refs.seekInput.disabled = !canSeek;
    if (!this.bgmSeekDragging) {
      if (canSeek) {
        refs.seekInput.value = String(Math.round((info.currentTime / info.duration) * 1000));
        refs.timeCur.textContent = this.formatAudioTime(info.currentTime);
        refs.timeDur.textContent = this.formatAudioTime(info.duration);
      } else {
        refs.seekInput.value = '0';
        refs.timeCur.textContent = '0:00';
        refs.timeDur.textContent = '--:--';
      }
    }

    for (const [id, row] of refs.rows.entries()) {
      const selected = id === entry.id;
      const rowPlaying = selected && isPlaying;
      row.classList.toggle('is-active', selected);
      row.classList.toggle('is-playing', rowPlaying);
      const stateEl = row.querySelector('.bgm-track-state');
      if (stateEl) {
        stateEl.textContent = rowPlaying ? '♪' : selected ? '❚❚' : '';
      }
    }
  }

  private startBgmProgressTimer(): void {
    this.stopBgmProgressTimer();
    this.bgmProgressTimer = window.setInterval(() => {
      if (this.isGalleryOpen && this.activeGalleryTab === 'bgm') {
        this.syncBgmPlayerUi();
      }
    }, 220);
  }

  private stopBgmProgressTimer(): void {
    if (this.bgmProgressTimer !== null) {
      window.clearInterval(this.bgmProgressTimer);
      this.bgmProgressTimer = null;
    }
  }

  private enqueueGalleryToast(label: string): void {
    this.toastQueue.push(label);
    if (!this.toastActive) {
      this.showNextToast();
    }
  }

  private showNextToast(): void {
    const next = this.toastQueue.shift();
    if (!next) {
      this.toastActive = false;
      this.hud.galleryToast.hidden = true;
      this.hud.galleryToast.classList.remove('is-visible');
      return;
    }

    this.toastActive = true;
    this.hud.galleryToastLabel.textContent = next;
    this.hud.galleryToast.hidden = false;
    this.hud.galleryToast.classList.remove('is-visible');
    void this.hud.galleryToast.offsetWidth;
    this.hud.galleryToast.classList.add('is-visible');

    if (this.toastHideTimer !== null) {
      window.clearTimeout(this.toastHideTimer);
    }

    this.toastHideTimer = window.setTimeout(() => {
      this.hud.galleryToast.classList.remove('is-visible');
      this.toastHideTimer = window.setTimeout(() => {
        this.showNextToast();
      }, 280);
    }, 3000);
  }

  private initGallery(): void {
    this.renderGallery();

    this.hud.galleryButton.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.setGalleryOpen(!this.isGalleryOpen);
    });

    this.hud.galleryCloseButton.addEventListener('click', () => {
      this.audio.playUiClick();
      this.setGalleryOpen(false);
    });

    this.hud.galleryTabCharacters.addEventListener('click', () => {
      this.audio.playUiClick();
      this.setGalleryTab('characters');
    });

    this.hud.galleryTabCgs.addEventListener('click', () => {
      this.audio.playUiClick();
      this.setGalleryTab('cgs');
    });

    this.hud.galleryTabBgm.addEventListener('click', () => {
      this.audio.playUiClick();
      this.setGalleryTab('bgm');
    });

    this.hud.galleryModal.addEventListener('click', (event: MouseEvent) => {
      if (event.target === this.hud.galleryModal) {
        this.setGalleryOpen(false);
      }
    });

    this.hud.galleryLightboxClose.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeLightbox();
    });

    this.hud.galleryLightbox.addEventListener('click', (event: MouseEvent) => {
      if (event.target === this.hud.galleryLightbox) {
        this.closeLightbox();
      }
    });
  }

  private findNearestNpc(maxDistance: number): NpcEntity | null {
    let closest: NpcEntity | null = null;
    let bestDist = maxDistance;

    for (const npc of this.currentLocation.npcs) {
      if (npc.hidden) {
        continue;
      }
      const dist = Math.abs(this.player.x - npc.x);
      if (dist <= bestDist) {
        bestDist = dist;
        closest = npc;
      }
    }

    return closest;
  }

  private findNearestProp(maxDistance: number): InteractiveProp | null {
    const props = this.currentLocation.props;
    if (!props || props.length === 0) {
      return null;
    }
    let closest: InteractiveProp | null = null;
    let bestDist = maxDistance;

    for (const prop of props) {
      const dist = Math.abs(this.player.x - prop.x);
      if (dist <= bestDist) {
        bestDist = dist;
        closest = prop;
      }
    }

    return closest;
  }

  private getInspectedPropIds(): Set<string> {
    const set = new Set<string>();
    if (this.flags.inspectedPoster) {
      set.add('poster_pengumuman');
    }
    if (this.flags.inspectedPond) {
      set.add('kolam_teratai');
    }
    if (this.flags.inspectedLetter) {
      set.add('surat_bersegel');
    }
    return set;
  }

  private findNearestPortal(margin: number): PortalDef | null {
    for (const portal of this.currentLocation.portals) {
      if (this.player.x >= portal.xStart - margin && this.player.x <= portal.xEnd + margin) {
        return portal;
      }
    }
    return null;
  }

  private createParticles(location: LocationDef): AmbientParticle[] {
    const count = location.id === 'taman_istana' ? 28 : 22;
    const list: AmbientParticle[] = [];

    for (let i = 0; i < count; i++) {
      let color = '#ffe0a3';
      let vx = 7 + Math.random() * 10;
      let vy = -3 + Math.random() * 6;
      let size = 1;

      if (location.id === 'taman_istana') {
        const isFirefly = i % 2 === 0;
        color = isFirefly ? '#d6ff9c' : '#f2c7d8';
        vx = isFirefly ? (Math.random() - 0.5) * 12 : -8 - Math.random() * 8;
        vy = isFirefly ? (Math.random() - 0.5) * 8 : 7 + Math.random() * 8;
        size = isFirefly ? 2 : 1;
      } else if (location.id === 'koridor_istana' || location.id === 'balairung') {
        color = i % 3 === 0 ? '#ffd778' : '#ff8c42';
        vx = (Math.random() - 0.5) * 6;
        vy = -10 - Math.random() * 14;
        size = i % 4 === 0 ? 2 : 1;
      }

      list.push({
        x: Math.random() * location.worldWidth,
        y: 28 + Math.random() * (location.groundY - 36),
        vx,
        vy,
        size,
        alpha: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        color
      });
    }

    return list;
  }

  private updateParticles(dt: number): void {
    const { worldWidth, groundY } = this.currentLocation;

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < -8) {
        p.x = worldWidth + 4;
      } else if (p.x > worldWidth + 8) {
        p.x = -4;
      }

      if (p.y < 20) {
        p.y = groundY - 10;
      } else if (p.y > groundY - 6) {
        p.y = 24;
      }
    }

    for (let i = this.footDusts.length - 1; i >= 0; i--) {
      const d = this.footDusts[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.alpha -= dt * 1.45;
      if (d.alpha <= 0.02) {
        this.footDusts.splice(i, 1);
      }
    }
  }
}
