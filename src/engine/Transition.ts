type TransitionPhase = 'idle' | 'fading_out' | 'hold' | 'fading_in';

export interface TransitionOptions {
  fadeOut?: number;
  hold?: number;
  fadeIn?: number;
}

const DEFAULT_FADE_OUT = 0.48;
const DEFAULT_HOLD = 0.2;
const DEFAULT_FADE_IN = 0.56;

export class Transition {
  private phase: TransitionPhase = 'idle';
  private timer = 0;
  private onMidpoint: (() => void) | null = null;

  private fadeOutDuration = DEFAULT_FADE_OUT;
  private holdDuration = DEFAULT_HOLD;
  private fadeInDuration = DEFAULT_FADE_IN;

  public get isActive(): boolean {
    return this.phase !== 'idle';
  }

  public get alpha(): number {
    switch (this.phase) {
      case 'idle':
        return 0;
      case 'fading_out': {
        const u = Math.min(1, this.timer / Math.max(0.01, this.fadeOutDuration));
        return u * u * (3 - 2 * u);
      }
      case 'hold':
        return 1;
      case 'fading_in': {
        const u = Math.min(1, this.timer / Math.max(0.01, this.fadeInDuration));
        return Math.max(0, 1 - u * u * (3 - 2 * u));
      }
    }
  }

  public start(onMidpoint: () => void, options?: TransitionOptions): boolean {
    if (this.phase !== 'idle') {
      return false;
    }

    this.fadeOutDuration = options?.fadeOut ?? DEFAULT_FADE_OUT;
    this.holdDuration = options?.hold ?? DEFAULT_HOLD;
    this.fadeInDuration = options?.fadeIn ?? DEFAULT_FADE_IN;
    this.phase = 'fading_out';
    this.timer = 0;
    this.onMidpoint = onMidpoint;
    return true;
  }

  public update(dt: number): void {
    if (this.phase === 'idle') {
      return;
    }

    this.timer += dt;

    if (this.phase === 'fading_out' && this.timer >= this.fadeOutDuration) {
      this.phase = 'hold';
      this.timer = 0;
      const callback = this.onMidpoint;
      this.onMidpoint = null;
      callback?.();
      return;
    }

    if (this.phase === 'hold' && this.timer >= this.holdDuration) {
      this.phase = 'fading_in';
      this.timer = 0;
      return;
    }

    if (this.phase === 'fading_in' && this.timer >= this.fadeInDuration) {
      this.phase = 'idle';
      this.timer = 0;
    }
  }
}
