import { AudioEngine } from '../engine/AudioEngine';
import { Camera } from '../engine/Camera';
import { InputManager } from '../engine/InputManager';
import { Transition } from '../engine/Transition';
import {
  AmbientParticle,
  BgmTrack,
  EndingId,
  GameMode,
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
  galleryCountCharacters: HTMLElement;
  galleryCountCgs: HTMLElement;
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
  prologScreen: HTMLElement;
  prologText: HTMLElement;
  prologNextHint: HTMLElement;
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
  private activeGalleryTab: 'characters' | 'cgs' = 'characters';
  private readonly gallery = new GalleryManager();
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
        }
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
      nextMode === 'battle' || nextMode === 'ending'
    );

    this.hud.titleScreen.hidden = nextMode !== 'title';
    this.hud.prologScreen.hidden = nextMode !== 'prolog';
    this.hud.epilogueScreen.hidden = nextMode !== 'epilogue';
  }

  private bindUiEvents(): void {
    const unlockAudio = (): void => {
      this.audio.unlock();
      if (this.mode === 'title') {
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
      this.setGalleryOpen(true);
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
    } else if (this.mode === 'battle' || this.mode === 'ending') {
      this.audio.playBgm(this.battle.getExpectedBgm());
    } else if (this.mode === 'explore' || this.mode === 'dialogue') {
      this.audio.playBgm(this.getLocationBgm(this.currentLocation.id));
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
    this.audio.playBgm('title');
    this.setMode('prolog');
    this.showPrologLine(0);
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

    if (this.mode !== 'explore') {
      this.input.setActionAvailable(false);
      return;
    }

    const locked = this.transition.isActive || this.isGalleryOpen || this.dialogue.isActive;
    const minX = 18;
    const maxX = this.currentLocation.worldWidth - 18;

    this.player.update(this.input.state, dt, minX, maxX, locked);

    this.camera.follow(
      this.player.x,
      this.player.facing,
      this.currentLocation.worldWidth,
      dt
    );

    const nearestNpc = this.findNearestNpc(56);
    const nearestPortal = this.findNearestPortal(28);
    this.input.setActionAvailable(Boolean(nearestNpc || nearestPortal));

    if (!locked) {
      if (this.currentLocation.id === 'balairung' && !this.duelTriggered && this.player.x >= 325) {
        this.triggerBalairungDuel();
        return;
      }

      this.handlePortals(nearestPortal);
      if (this.mode === 'explore') {
        this.handleInteraction(nearestNpc, nearestPortal);
      }
    }
  }

  private render(): void {
    const camOffset = this.camera.getOffset();
    const nearestNpc = this.mode === 'explore' ? this.findNearestNpc(56) : null;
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
      particles: this.particles,
      nearestNpc,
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

  private handleInteraction(nearestNpc: NpcEntity | null, nearestPortal: PortalDef | null): void {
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
    }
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

    this.setMode('dialogue');
    this.dialogue.start(lines, () => {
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
    this.visitedLocations.add(locationId);

    this.player.place(spawnX, nextLocation.groundY, facing);
    this.camera.snap(spawnX, nextLocation.worldWidth);
    this.particles = this.createParticles(nextLocation);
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
          if (item === 'ending_a' || item === 'ending_b') {
            this.unlockedEndings.add(item);
          }
        }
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
    this.hud.titleEndingsPill.textContent = `Ending Terbuka: ${this.unlockedEndings.size} / 2`;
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

  private setGalleryOpen(open: boolean): void {
    this.isGalleryOpen = open;
    if (open) {
      this.renderGallery();
    } else {
      this.closeLightbox();
    }
    this.hud.galleryModal.hidden = !open;
    this.hud.appRoot.classList.toggle('is-gallery-open', open);
    this.hud.galleryButton.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  private setGalleryTab(tab: 'characters' | 'cgs'): void {
    if (this.activeGalleryTab === tab) {
      return;
    }
    this.activeGalleryTab = tab;
    this.hud.galleryTabCharacters.classList.toggle('is-active', tab === 'characters');
    this.hud.galleryTabCharacters.setAttribute('aria-selected', tab === 'characters' ? 'true' : 'false');
    this.hud.galleryTabCgs.classList.toggle('is-active', tab === 'cgs');
    this.hud.galleryTabCgs.setAttribute('aria-selected', tab === 'cgs' ? 'true' : 'false');
    this.renderGallery();
  }

  private renderGallery(): void {
    const counts = this.gallery.getCounts();
    this.hud.galleryProgress.textContent = `${counts.totalUnlocked} / ${counts.totalAll} Terbuka`;
    this.hud.galleryCountCharacters.textContent = `${counts.charactersUnlocked}/${counts.charactersTotal}`;
    this.hud.galleryCountCgs.textContent = `${counts.cgsUnlocked}/${counts.cgsTotal}`;

    this.hud.galleryContent.innerHTML = '';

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
    wrap.append(imgWrap, meta);
    this.hud.galleryLightboxBody.appendChild(wrap);
    this.hud.galleryLightbox.hidden = false;
  }

  private closeLightbox(): void {
    if (!this.isLightboxOpen) {
      return;
    }
    this.isLightboxOpen = false;
    this.hud.galleryLightbox.hidden = true;
    this.hud.galleryLightboxBody.innerHTML = '';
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
  }
}
