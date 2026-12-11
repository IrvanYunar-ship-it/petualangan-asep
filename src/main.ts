import './styles.css';
import './fonts.css';
import './menu.css';
import { InputManager } from './engine/InputManager';
import { ViewportManager } from './engine/ViewportManager';
import { AssetManager } from './game/AssetManager';
import { Game } from './game/Game';

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Elemen DOM #${id} tidak ditemukan.`);
  }
  return element as T;
}

window.addEventListener('DOMContentLoaded', async () => {
  const viewport = new ViewportManager();
  viewport.bindButtons(getElement<HTMLButtonElement>('btn-fullscreen'));

  const canvas = getElement<HTMLCanvasElement>('game-canvas');
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  const touchControls = getElement<HTMLElement>('touch-controls');
  const dpadContainer = touchControls.querySelector('.touch-dpad') as HTMLElement | null;

  const input = new InputManager({
    leftButton: getElement<HTMLButtonElement>('btn-left'),
    rightButton: getElement<HTMLButtonElement>('btn-right'),
    actionButton: getElement<HTMLButtonElement>('btn-action'),
    toggleTouchButton: getElement<HTMLButtonElement>('btn-toggle-touch'),
    touchControls,
    dpadContainer: dpadContainer ?? undefined,
    duelAttackButton: getElement<HTMLButtonElement>('btn-duel-attack'),
    duelParryButton: getElement<HTMLButtonElement>('btn-duel-parry'),
    duelDashButton: getElement<HTMLButtonElement>('btn-duel-dash'),
    duelSpecialButton: getElement<HTMLButtonElement>('btn-duel-special')
  });

  const assets = new AssetManager();
  await assets.preload();

  const game = new Game(
    canvas,
    input,
    {
      appRoot: getElement<HTMLElement>('app'),
      viewportFrame: getElement<HTMLElement>('viewport-frame'),
      locationName: getElement<HTMLElement>('location-name'),
      locationTime: getElement<HTMLElement>('location-time'),
      locationDots: getElement<HTMLElement>('location-dots'),
      locationBanner: getElement<HTMLElement>('location-banner'),
      bannerTime: getElement<HTMLElement>('banner-time'),
      bannerTitle: getElement<HTMLElement>('banner-title'),
      sceneFadeCurtain: getElement<HTMLElement>('scene-fade-curtain'),
      muteButton: getElement<HTMLButtonElement>('btn-mute'),
      galleryButton: getElement<HTMLButtonElement>('btn-gallery'),
      galleryModal: getElement<HTMLElement>('gallery-modal'),
      galleryProgress: getElement<HTMLElement>('gallery-progress'),
      galleryTabCharacters: getElement<HTMLButtonElement>('tab-gallery-characters'),
      galleryTabCgs: getElement<HTMLButtonElement>('tab-gallery-cgs'),
      galleryTabBgm: getElement<HTMLButtonElement>('tab-gallery-bgm'),
      galleryCountCharacters: getElement<HTMLElement>('tab-count-characters'),
      galleryCountCgs: getElement<HTMLElement>('tab-count-cgs'),
      galleryCountBgm: getElement<HTMLElement>('tab-count-bgm'),
      galleryContent: getElement<HTMLElement>('gallery-content'),
      galleryCloseButton: getElement<HTMLButtonElement>('btn-close-gallery'),
      galleryLightbox: getElement<HTMLElement>('gallery-lightbox'),
      galleryLightboxBody: getElement<HTMLElement>('lightbox-body'),
      galleryLightboxClose: getElement<HTMLButtonElement>('btn-close-lightbox'),
      galleryToast: getElement<HTMLElement>('gallery-toast'),
      galleryToastLabel: getElement<HTMLElement>('gallery-toast-label'),
      pauseOverlay: getElement<HTMLElement>('pause-overlay'),
      resumeGameButton: getElement<HTMLButtonElement>('btn-resume-game'),
      titleScreen: getElement<HTMLElement>('title-screen'),
      titleEndingsPill: getElement<HTMLElement>('title-endings-pill'),
      startGameButton: getElement<HTMLButtonElement>('btn-start-game'),
      titleGalleryButton: getElement<HTMLButtonElement>('btn-title-gallery'),
      titleMusicButton: getElement<HTMLButtonElement>('btn-title-music'),
      prologScreen: getElement<HTMLElement>('prolog-screen'),
      prologCgImg: getElement<HTMLImageElement>('prolog-cg-img'),
      prologText: getElement<HTMLElement>('prolog-text'),
      prologNextHint: getElement<HTMLElement>('prolog-next-hint'),
      dialogueCgBackdrop: getElement<HTMLElement>('dialogue-cg-backdrop'),
      dialogueCgImg: getElement<HTMLImageElement>('dialogue-cg-img'),
      epilogueScreen: getElement<HTMLElement>('epilogue-screen'),
      epilogueBadge: getElement<HTMLElement>('epilogue-badge'),
      epilogueTitle: getElement<HTMLElement>('epilogue-title'),
      epilogueSubtitle: getElement<HTMLElement>('epilogue-subtitle'),
      epilogueSummary: getElement<HTMLElement>('epilogue-summary'),
      otherEndingButton: getElement<HTMLButtonElement>('btn-other-ending'),
      replayGameButton: getElement<HTMLButtonElement>('btn-replay-game'),
      dialogue: {
        overlay: getElement<HTMLElement>('dialogue-overlay'),
        box: getElement<HTMLElement>('dialogue-box'),
        stageLeft: getElement<HTMLElement>('vn-left'),
        stageLeftImg: getElement<HTMLImageElement>('vn-left-img'),
        stageRight: getElement<HTMLElement>('vn-right'),
        stageRightImg: getElement<HTMLImageElement>('vn-right-img'),
        speaker: getElement<HTMLElement>('dialogue-speaker'),
        role: getElement<HTMLElement>('dialogue-role'),
        text: getElement<HTMLElement>('dialogue-text'),
        nextHint: getElement<HTMLElement>('dialogue-next-hint'),
        choices: getElement<HTMLElement>('dialogue-choices')
      },
      battle: {
        duel: {
          root: getElement<HTMLElement>('duel-hud'),
          asepHpFill: getElement<HTMLElement>('duel-asep-hp'),
          resolveFill: getElement<HTMLElement>('duel-resolve-fill'),
          resolveLabel: getElement<HTMLElement>('duel-resolve-label'),
          raphaelHpFill: getElement<HTMLElement>('duel-raphael-hp'),
          enemyName: getElement<HTMLElement>('duel-enemy-name'),
          phaseMark: getElement<HTMLElement>('duel-phase-mark'),
          phaseLabel: getElement<HTMLElement>('duel-phase'),
          banner: getElement<HTMLElement>('duel-banner'),
          defeatPanel: getElement<HTMLElement>('duel-defeat'),
          retryButton: getElement<HTMLButtonElement>('btn-duel-retry'),
          acceptButton: getElement<HTMLButtonElement>('btn-duel-accept'),
          specialButton: getElement<HTMLButtonElement>('btn-duel-special'),
          parryButton: getElement<HTMLButtonElement>('btn-duel-parry')
        },
        cutin: {
          overlay: getElement<HTMLElement>('cutin-overlay'),
          portrait: getElement<HTMLImageElement>('cutin-portrait'),
          title: getElement<HTMLElement>('cutin-title'),
          shout: getElement<HTMLElement>('cutin-shout')
        },
        cg: {
          overlay: getElement<HTMLElement>('cg-overlay'),
          imgA: getElement<HTMLImageElement>('cg-img-a'),
          imgB: getElement<HTMLImageElement>('cg-img-b'),
          tag: getElement<HTMLElement>('cg-tag'),
          title: getElement<HTMLElement>('cg-title')
        },
        finalClashPrompt: getElement<HTMLElement>('final-clash-prompt'),
        finalClashButton: getElement<HTMLButtonElement>('btn-final-clash'),
        endingCrawl: {
          overlay: getElement<HTMLElement>('ending-crawl-overlay'),
          track: getElement<HTMLElement>('ending-crawl-track'),
          hint: getElement<HTMLElement>('ending-crawl-hint'),
          continueHint: getElement<HTMLElement>('ending-crawl-continue')
        },
        endingAHug: {
          overlay: getElement<HTMLElement>('ending-a-hug-panel'),
          img: getElement<HTMLImageElement>('ending-a-hug-img'),
          subtitle: getElement<HTMLElement>('ending-a-subtitle'),
          speaker: getElement<HTMLElement>('ending-a-sub-speaker'),
          text: getElement<HTMLElement>('ending-a-sub-text')
        }
      }
    },
    assets,
    () => {
      if (viewport.isTouchDevice && viewport.canFullscreen && !viewport.isFullscreen) {
        void viewport.enterFullscreenAndLandscape();
      }
    }
  );

  game.start();

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    if (import.meta.env.PROD) {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore registration failure on unsupported/offline singlefile environments.
      });
    } else {
      // Dev mode: ensure any previously registered SW/cache does not serve stale src/ files.
      const hadController = Boolean(navigator.serviceWorker.controller);
      Promise.all([
        navigator.serviceWorker.getRegistrations().then((regs) =>
          Promise.all(regs.map((reg) => reg.unregister()))
        ),
        'caches' in window
          ? caches.keys().then((keys) =>
              Promise.all(keys.filter((k) => k.startsWith('asep-')).map((k) => caches.delete(k)))
            )
          : Promise.resolve([])
      ])
        .then(([unregistered]) => {
          if (hadController && unregistered.some(Boolean)) {
            window.location.reload();
          }
        })
        .catch(() => {});
    }
  }
});
