interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Title screen menu: keyboard/hover selection, sound toggle label, and the "Pasang di HP"
 * PWA install entry (native prompt on Android/desktop Chrome, instructions on iOS).
 */
export class TitleMenu {
  private readonly items: HTMLButtonElement[];
  private selected = 0;
  private deferredPrompt: BeforeInstallPromptEvent | null = null;

  private readonly soundButton: HTMLButtonElement;
  private readonly installButton: HTMLButtonElement;
  private readonly installHelp: HTMLElement;
  private readonly installHelpText: HTMLElement;

  constructor(
    root: HTMLElement,
    private readonly isMuted: () => boolean,
    private readonly onToggleSound: () => void,
    private readonly onSelectSfx: () => void
  ) {
    this.soundButton = root.querySelector<HTMLButtonElement>('#btn-title-sound')!;
    this.installButton = root.querySelector<HTMLButtonElement>('#btn-install')!;
    this.installHelp = root.querySelector<HTMLElement>('#install-help')!;
    this.installHelpText = root.querySelector<HTMLElement>('#install-help-text')!;
    this.items = Array.from(root.querySelectorAll<HTMLButtonElement>('.title-menu .title-menu-item'));

    this.items.forEach((item, index) => {
      item.addEventListener('pointerenter', () => this.select(index, false));
      item.addEventListener('focus', () => this.select(index, false));
    });

    this.soundButton.addEventListener('click', () => {
      this.onToggleSound();
      this.syncSound();
    });

    root.querySelector('#btn-install-close')?.addEventListener('click', () => this.closeHelp());
    this.installButton.addEventListener('click', () => void this.handleInstall());

    this.setupInstall();
    this.syncSound();
    this.select(0, false);
  }

  public get isHelpOpen(): boolean {
    return !this.installHelp.hidden;
  }

  public syncSound(): void {
    this.soundButton.textContent = this.isMuted() ? 'Suara: Mati' : 'Suara: Nyala';
  }

  /** Returns true if the key was consumed. */
  public handleKey(code: string): boolean {
    if (this.isHelpOpen) {
      if (code === 'Escape' || code === 'Enter' || code === 'Space') {
        this.closeHelp();
      }
      return true;
    }

    const visible = this.visibleItems();
    const pos = Math.max(0, visible.indexOf(this.items[this.selected]));

    if (code === 'ArrowDown' || code === 'KeyS') {
      this.select(this.items.indexOf(visible[(pos + 1) % visible.length]), true);
      return true;
    }
    if (code === 'ArrowUp' || code === 'KeyW') {
      this.select(this.items.indexOf(visible[(pos - 1 + visible.length) % visible.length]), true);
      return true;
    }
    if (code === 'Enter' || code === 'Space') {
      this.items[this.selected]?.click();
      return true;
    }
    return false;
  }

  private visibleItems(): HTMLButtonElement[] {
    return this.items.filter((item) => !item.hidden);
  }

  private select(index: number, sfx: boolean): void {
    if (index < 0 || index === this.selected && this.items[index].classList.contains('is-selected')) {
      return;
    }
    this.selected = index;
    this.items.forEach((item, i) => item.classList.toggle('is-selected', i === index));
    if (sfx) {
      this.onSelectSfx();
    }
  }

  private isStandalone(): boolean {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  }

  private isIos(): boolean {
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }

  private isMobileBrowser(): boolean {
    return (
      window.location.protocol !== 'file:' &&
      (/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent) ||
        window.matchMedia('(pointer: coarse)').matches)
    );
  }

  private setupInstall(): void {
    if (this.isStandalone() || window.location.protocol === 'file:') {
      return;
    }

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.deferredPrompt = event as BeforeInstallPromptEvent;
      this.installButton.hidden = false;
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.installButton.hidden = true;
      this.select(0, false);
    });

    // Show install option on mobile browsers right away (native prompt on Android when ready,
    // or clean step-by-step instructions on iOS / browsers without beforeinstallprompt).
    if (this.isMobileBrowser()) {
      this.installButton.hidden = false;
    }
  }

  private async handleInstall(): Promise<void> {
    if (this.deferredPrompt) {
      const prompt = this.deferredPrompt;
      this.deferredPrompt = null;
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') {
        this.installButton.hidden = true;
      }
      return;
    }

    this.installHelpText.textContent = this.isIos()
      ? 'Ketuk ikon Bagikan di Safari, pilih "Tambah ke Layar Utama", lalu buka game dari ikonnya.'
      : 'Buka menu browser, pilih "Instal aplikasi" atau "Tambahkan ke layar utama".';
    this.installHelp.hidden = false;
  }

  private closeHelp(): void {
    this.installHelp.hidden = true;
  }
}
