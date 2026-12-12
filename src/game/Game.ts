import { AudioEngine } from '../engine/AudioEngine';
import { Camera } from '../engine/Camera';
import { InputManager } from '../engine/InputManager';
import { Transition } from '../engine/Transition';
import {
  AmbientParticle,
  BgmTrack,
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
  pauseOverlay: HTMLElement;
  resumeGameButton: HTMLButtonElement;
  titleScreen: HTMLElement;
  titleEndingsPill: HTMLElement;
  startGameButton: HTMLButtonElement;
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
  private stageLocationOverride: LocationDef | null = null;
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
        onSetStageLocation: (locationId) => {
          this.stageLocationOverride = locationId ? LOCATIONS[locationId] : null;
          if (this.stageLocationOverride) {
            this.particles = this.createParticles(this.stageLocationOverride);
            this.footDusts = [];
            this.hud.viewportFrame.dataset.time = this.stageLocationOverride.timeOfDay;
          } else {
            this.particles = this.createParticles(this.currentLocation);
            this.hud.viewportFrame.dataset.time = this.currentLocation.timeOfDay;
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
      case 'teras_fajar':
        return 'taman_istana';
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
    this.stageLocationOverride = null;
    this.visitedLocations.clear();
    this.visitedLocations.add('alun_alun');
    this.battle.reset();
    this.dialogue.close();

    this.prologIndex = 0;
    this.hud.prologCgImg.src = this.assets.getCgUrl('prolog_bayangan');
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
      ? 'Ketuk ›'
      : '[Spasi] ›';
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

    if (this.mode === 'dialogue' && this.dialogueFocusX !== null) {
      this.camera.focusPoint(this.dialogueFocusX, this.currentLocation.worldWidth, 1.07, dt);
    }

    if (this.mode !== 'explore') {
      this.input.setActionAvailable(false);
      return;
    }

    const locked = this.transition.isActive || this.dialogue.isActive;
    const minX = 18;
    let maxX = this.currentLocation.worldWidth - 18;
    if (this.currentLocation.id === 'alun_alun' && !this.flags.spokeToPenjaga) {
      maxX = Math.min(maxX, 764);
    } else if (this.currentLocation.id === 'taman_istana' && !this.flags.talkedToSurni) {
      maxX = Math.min(maxX, 858);
    } else if (this.currentLocation.id === 'koridor_istana' && !this.flags.passedKoridorGuard) {
      maxX = Math.min(maxX, 710);
    }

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

      if (this.dialogueCooldown <= 0 && this.input.state.right) {
        if (this.currentLocation.id === 'alun_alun' && !this.flags.spokeToPenjaga && this.player.x >= maxX - 1) {
          const guard = this.currentLocation.npcs.find((n) => n.id === 'penjaga_gerbang');
          if (guard) {
            this.startNpcDialogue(guard);
            return;
          }
        }
        if (this.currentLocation.id === 'koridor_istana' && !this.flags.passedKoridorGuard && this.player.x >= maxX - 1) {
          const guard = this.currentLocation.npcs.find((n) => n.id === 'pengawal_malam');
          if (guard) {
            this.startNpcDialogue(guard);
            return;
          }
        }
      }

      this.handlePortals(nearestPortal);
      if (this.mode === 'explore') {
        this.handleInteraction(nearestNpc, nearestProp, nearestPortal);
      }
    }
  }

  private render(): void {
    const camOffset = this.camera.getOffset();
    const activeLocation = this.stageLocationOverride ?? this.currentLocation;
    const nearestNpc = this.mode === 'explore' ? this.findNearestNpc(56) : null;
    const nearestProp = this.mode === 'explore' && !nearestNpc ? this.findNearestProp(50) : null;
    const nearestPortal = this.mode === 'explore' ? this.findNearestPortal(28) : null;
    const hidePrompts = this.mode !== 'explore';

    this.hud.sceneFadeCurtain.style.opacity =
      this.transition.alpha > 0.001 ? this.transition.alpha.toFixed(3) : '0';

    this.renderer.render({
      location: activeLocation,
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
    if (portal.id === 'to_taman' && !this.flags.spokeToPenjaga) {
      const guard = this.currentLocation.npcs.find((n) => n.id === 'penjaga_gerbang');
      if (guard) {
        this.startNpcDialogue(guard);
      }
      return;
    }

    if (portal.id === 'to_koridor' && !this.flags.talkedToSurni) {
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
      if (shouldTriggerKoridorSkirmish && !this.flags.passedKoridorGuard) {
        this.dialogueFocusX = null;
        this.battle.startKoridorSkirmish(this.flags, this.player.x, (finalPlayerX) => {
          this.player.place(finalPlayerX, this.currentLocation.groundY, 'right');
          this.camera.snap(finalPlayerX, this.currentLocation.worldWidth);
          this.dialogueCooldown = 0.25;
          this.setMode('explore');
          this.audio.playBgm('koridor_istana');
        });
        return;
      }
      if (npc.id === 'putri_surni_taman' && this.flags.talkedToSurni && !npc.hidden) {
        this.audio.playPortalStep();
        this.transition.start(() => {
          this.dialogueFocusX = null;
          npc.hidden = true;
          this.dialogueCooldown = 0.25;
          this.setMode('explore');
        });
        return;
      }
      this.dialogueFocusX = null;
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
      this.stageLocationOverride = null;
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
      } else if (location.id === 'teras_fajar') {
        // Warm frangipani petals drifting on the dawn breeze.
        color = i % 3 === 0 ? '#ffe3a8' : i % 3 === 1 ? '#f7cad7' : '#fff2cf';
        vx = -8 - Math.random() * 10;
        vy = 5 + Math.random() * 7;
        size = i % 5 === 0 ? 2 : 1;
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
    const { worldWidth, groundY } = this.stageLocationOverride ?? this.currentLocation;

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
