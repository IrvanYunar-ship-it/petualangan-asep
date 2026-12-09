interface WebkitFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface WebkitFullscreenDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface LockableScreenOrientation {
  lock?: (orientation: string) => Promise<void>;
}

/**
 * Syncs `--app-w` / `--app-h` to `window.visualViewport` (preventing Chrome mobile address-bar
 * clipping), tracks touch-device status via `.is-touch-device`, and manages fullscreen +
 * landscape orientation locking.
 */
export class ViewportManager {
  private _isTouchDevice: boolean;
  private hudButton: HTMLButtonElement | null = null;
  private resyncTimers: number[] = [];

  constructor() {
    this._isTouchDevice = this.detectTouchDevice();
    this.applyTouchClass();

    if (!this._isTouchDevice) {
      const onFirstTouch = (event: PointerEvent): void => {
        if (event.pointerType === 'touch') {
          this._isTouchDevice = true;
          this.applyTouchClass();
          this.syncFullscreenButtons();
          window.removeEventListener('pointerdown', onFirstTouch);
        }
      };
      window.addEventListener('pointerdown', onFirstTouch, { passive: true });
    }

    this.syncViewport();
    const onViewportChange = (): void => this.syncViewport();
    const onDelayedViewportChange = (): void => this.scheduleDelayedSync();

    window.addEventListener('resize', onViewportChange, { passive: true });
    window.addEventListener('orientationchange', onDelayedViewportChange, { passive: true });
    document.addEventListener('fullscreenchange', onDelayedViewportChange);
    document.addEventListener('webkitfullscreenchange', onDelayedViewportChange);

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportChange, { passive: true });
      window.visualViewport.addEventListener('scroll', onViewportChange, { passive: true });
    }
  }

  public get isTouchDevice(): boolean {
    return this._isTouchDevice;
  }

  public get canFullscreen(): boolean {
    const doc = document as WebkitFullscreenDocument;
    const root = document.documentElement as WebkitFullscreenElement;
    const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? true;
    return (
      Boolean(enabled) &&
      (typeof root.requestFullscreen === 'function' ||
        typeof root.webkitRequestFullscreen === 'function')
    );
  }

  public get isFullscreen(): boolean {
    const doc = document as WebkitFullscreenDocument;
    return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  }

  public syncViewport(): void {
    const vv = window.visualViewport;
    const w = Math.round(vv?.width ?? window.innerWidth);
    const h = Math.round(vv?.height ?? window.innerHeight);

    const style = document.documentElement.style;
    style.setProperty('--app-w', `${w}px`);
    style.setProperty('--app-h', `${h}px`);

    if (window.scrollY !== 0 || window.scrollX !== 0) {
      window.scrollTo(0, 0);
    }
    this.syncFullscreenButtons();
  }

  public async enterFullscreenAndLandscape(): Promise<void> {
    if (!this.canFullscreen) {
      return;
    }

    const root = document.documentElement as WebkitFullscreenElement;
    if (!this.isFullscreen) {
      try {
        if (typeof root.requestFullscreen === 'function') {
          try {
            await root.requestFullscreen({ navigationUI: 'hide' });
          } catch {
            await root.requestFullscreen();
          }
        } else if (typeof root.webkitRequestFullscreen === 'function') {
          await root.webkitRequestFullscreen();
        }
      } catch {
        // Ignore if user gesture expired or browser blocks fullscreen.
      }
    }

    try {
      const orientation = screen.orientation as LockableScreenOrientation | undefined;
      if (orientation && typeof orientation.lock === 'function') {
        await orientation.lock('landscape');
      }
    } catch {
      // Ignore on browsers that forbid orientation.lock outside standalone/fullscreen.
    }

    this.syncViewport();
  }

  public async exitFullscreen(): Promise<void> {
    if (!this.isFullscreen) {
      return;
    }
    const doc = document as WebkitFullscreenDocument;
    try {
      if (typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (typeof doc.webkitExitFullscreen === 'function') {
        await doc.webkitExitFullscreen();
      }
    } catch {
      // Ignore exit errors.
    }
    this.syncViewport();
  }

  public async toggleFullscreen(): Promise<void> {
    if (this.isFullscreen) {
      await this.exitFullscreen();
    } else {
      await this.enterFullscreenAndLandscape();
    }
    this.syncFullscreenButtons();
  }

  public bindButtons(hudButton: HTMLButtonElement, rotateButton?: HTMLButtonElement): void {
    this.hudButton = hudButton;

    if (!this.canFullscreen) {
      hudButton.hidden = true;
      if (rotateButton) {
        rotateButton.hidden = true;
      }
      return;
    }

    hudButton.hidden = false;
    hudButton.addEventListener('click', () => {
      void this.toggleFullscreen();
    });

    if (rotateButton) {
      rotateButton.hidden = false;
      rotateButton.addEventListener('click', () => {
        void this.enterFullscreenAndLandscape();
      });
    }

    document.addEventListener('fullscreenchange', () => this.syncFullscreenButtons());
    document.addEventListener('webkitfullscreenchange', () => this.syncFullscreenButtons());
    this.syncFullscreenButtons();
  }

  private detectTouchDevice(): boolean {
    return (
      window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0
    );
  }

  private applyTouchClass(): void {
    document.documentElement.classList.toggle('is-touch-device', this._isTouchDevice);
  }

  private scheduleDelayedSync(): void {
    this.syncViewport();
    for (const id of this.resyncTimers) {
      window.clearTimeout(id);
    }
    this.resyncTimers = [
      window.setTimeout(() => this.syncViewport(), 120),
      window.setTimeout(() => this.syncViewport(), 350)
    ];
  }

  private syncFullscreenButtons(): void {
    if (!this.hudButton) {
      return;
    }
    const active = this.isFullscreen;
    this.hudButton.setAttribute('aria-pressed', active ? 'true' : 'false');
    this.hudButton.classList.toggle('is-active', active);
    if (active) {
      this.hudButton.textContent = '✕';
    } else {
      this.hudButton.textContent = this._isTouchDevice ? '⛶ Penuh' : '⛶';
    }
    this.hudButton.title = active
      ? 'Keluar dari Mode Layar Penuh'
      : 'Mode Layar Penuh (sembunyikan bar browser)';
    this.hudButton.setAttribute(
      'aria-label',
      active ? 'Keluar dari Mode Layar Penuh' : 'Mode Layar Penuh'
    );
  }
}
