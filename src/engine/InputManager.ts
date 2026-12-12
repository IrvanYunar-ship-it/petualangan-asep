import { InputState } from '../types';

export interface InputElements {
  leftButton: HTMLButtonElement;
  rightButton: HTMLButtonElement;
  actionButton: HTMLButtonElement;
  toggleTouchButton: HTMLButtonElement;
  touchControls: HTMLElement;
  dpadContainer?: HTMLElement;
  duelAttackButton?: HTMLButtonElement;
  duelParryButton?: HTMLButtonElement;
  duelDashButton?: HTMLButtonElement;
  duelUltimateButton?: HTMLButtonElement;
}

export class InputManager {
  private readonly keysDown = new Set<string>();
  private readonly pointerRoles = new Map<number, 'left' | 'right' | 'action'>();
  private readonly dpadPointerIds = new Set<number>();
  private readonly attackPointerIds = new Set<number>();
  private readonly elements: InputElements;
  private touchOverride: 'auto' | 'show' | 'hide' = 'auto';

  private _state: InputState = {
    left: false,
    right: false,
    interactPressed: false,
    interactHeld: false,
    attackPressed: false,
    attackHeld: false,
    attackReleased: false,
    parryPressed: false,
    dashPressed: false,
    ultPressed: false
  };

  constructor(elements: InputElements) {
    this.elements = elements;
    this.bindKeyboard();
    this.bindPointerButtons();
    this.bindToggleButton();
    this.bindWindowSafety();
  }

  public get state(): Readonly<InputState> {
    return this._state;
  }

  public endFrame(): void {
    this._state.interactPressed = false;
    this._state.attackPressed = false;
    this._state.attackReleased = false;
    this._state.parryPressed = false;
    this._state.dashPressed = false;
    this._state.ultPressed = false;
  }

  public setActionAvailable(available: boolean): void {
    this.elements.actionButton.classList.toggle('is-available', available);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (event: KeyboardEvent) => {
      if (this.isMovementOrActionKey(event.code)) {
        event.preventDefault();
      }

      const wasDown = this.keysDown.has(event.code);
      this.keysDown.add(event.code);

      if (!wasDown && this.isInteractKey(event.code)) {
        this._state.interactPressed = true;
      }
      if (!wasDown) {
        this.registerDuelKey(event.code);
      }
      if (this.isAttackKey(event.code)) {
        this._state.attackHeld = true;
      }

      this.syncState();
    });

    window.addEventListener('keyup', (event: KeyboardEvent) => {
      this.keysDown.delete(event.code);
      if (this.isAttackKey(event.code)) {
        const stillHeld =
          this.keysDown.has('KeyJ') ||
          this.keysDown.has('Space') ||
          this.attackPointerIds.size > 0;
        this._state.attackHeld = stillHeld;
        if (!stillHeld) {
          this._state.attackReleased = true;
        }
      }
      this.syncState();
    });
  }

  private bindPointerButtons(): void {
    this.elements.touchControls.addEventListener('contextmenu', (event) => {
      event.preventDefault();
    });

    const dpad = this.elements.dpadContainer ?? this.elements.leftButton.parentElement;
    if (dpad) {
      this.bindDpad(dpad);
    } else {
      this.bindButton(this.elements.leftButton, 'left');
      this.bindButton(this.elements.rightButton, 'right');
    }

    this.bindButton(this.elements.actionButton, 'action');
    this.bindAttackButton(this.elements.duelAttackButton);
    this.bindDuelButton(this.elements.duelParryButton, 'parryPressed');
    this.bindDuelButton(this.elements.duelDashButton, 'dashPressed');
    this.bindDuelButton(this.elements.duelUltimateButton, 'ultPressed');
  }

  private bindDpad(container: HTMLElement): void {
    const resolveDpadRole = (clientX: number): 'left' | 'right' => {
      const rect = container.getBoundingClientRect();
      return clientX < rect.left + rect.width * 0.5 ? 'left' : 'right';
    };

    const syncDpadVisuals = (): void => {
      this.elements.leftButton.classList.toggle('is-pressed', this.hasPointerRole('left'));
      this.elements.rightButton.classList.toggle('is-pressed', this.hasPointerRole('right'));
    };

    container.addEventListener('pointerdown', (event: PointerEvent) => {
      event.preventDefault();
      if (container.setPointerCapture) {
        try {
          container.setPointerCapture(event.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable in synthetic events.
        }
      }
      this.dpadPointerIds.add(event.pointerId);
      this.pointerRoles.set(event.pointerId, resolveDpadRole(event.clientX));
      syncDpadVisuals();
      this.syncState();
    });

    container.addEventListener('pointermove', (event: PointerEvent) => {
      if (!this.dpadPointerIds.has(event.pointerId)) {
        return;
      }
      const nextRole = resolveDpadRole(event.clientX);
      if (this.pointerRoles.get(event.pointerId) !== nextRole) {
        this.pointerRoles.set(event.pointerId, nextRole);
        syncDpadVisuals();
        this.syncState();
      }
    });

    const release = (event: PointerEvent): void => {
      this.dpadPointerIds.delete(event.pointerId);
      const role = this.pointerRoles.get(event.pointerId);
      if (role === 'left' || role === 'right') {
        this.pointerRoles.delete(event.pointerId);
      }
      syncDpadVisuals();
      this.syncState();
    };

    container.addEventListener('pointerup', release);
    container.addEventListener('pointercancel', release);
    container.addEventListener('lostpointercapture', release);
  }

  private bindAttackButton(button: HTMLButtonElement | undefined): void {
    if (!button) {
      return;
    }
    button.addEventListener('pointerdown', (event: PointerEvent) => {
      event.preventDefault();
      this.attackPointerIds.add(event.pointerId);
      this._state.attackPressed = true;
      this._state.attackHeld = true;
      button.classList.add('is-pressed');
      if (event.pointerType === 'touch') {
        this.vibrate(8);
      }
    });
    const release = (event: PointerEvent): void => {
      this.attackPointerIds.delete(event.pointerId);
      button.classList.remove('is-pressed');
      const stillHeld =
        this.attackPointerIds.size > 0 ||
        this.keysDown.has('KeyJ') ||
        this.keysDown.has('Space');
      this._state.attackHeld = stillHeld;
      if (!stillHeld) {
        this._state.attackReleased = true;
      }
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', release);
    button.addEventListener('lostpointercapture', release);
  }

  private bindDuelButton(
    button: HTMLButtonElement | undefined,
    flag: 'parryPressed' | 'dashPressed' | 'ultPressed'
  ): void {
    if (!button) {
      return;
    }
    button.addEventListener('pointerdown', (event: PointerEvent) => {
      event.preventDefault();
      this._state[flag] = true;
      button.classList.add('is-pressed');
      if (event.pointerType === 'touch') {
        this.vibrate(8);
      }
    });
    const release = (): void => {
      button.classList.remove('is-pressed');
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', release);
    button.addEventListener('lostpointercapture', release);
  }

  private registerDuelKey(code: string): void {
    if (code === 'KeyJ' || code === 'Space') {
      this._state.attackPressed = true;
    } else if (code === 'KeyK' || code === 'ShiftLeft' || code === 'ShiftRight') {
      this._state.parryPressed = true;
    } else if (code === 'KeyL' || code === 'KeyC') {
      this._state.dashPressed = true;
    } else if (code === 'KeyU' || code === 'KeyE') {
      this._state.ultPressed = true;
    }
  }

  private bindButton(button: HTMLButtonElement, role: 'left' | 'right' | 'action'): void {
    button.addEventListener('pointerdown', (event: PointerEvent) => {
      event.preventDefault();
      if (button.setPointerCapture) {
        try {
          button.setPointerCapture(event.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable in synthetic events.
        }
      }

      const alreadyHeld = this.hasPointerRole(role);
      this.pointerRoles.set(event.pointerId, role);
      button.classList.add('is-pressed');

      if (role === 'action' && !alreadyHeld) {
        this._state.interactPressed = true;
        if (event.pointerType === 'touch') {
          this.vibrate(8);
        }
      }

      this.syncState();
    });

    const release = (event: PointerEvent): void => {
      if (this.pointerRoles.get(event.pointerId) === role) {
        this.pointerRoles.delete(event.pointerId);
      }
      if (!this.hasPointerRole(role)) {
        button.classList.remove('is-pressed');
      }
      this.syncState();
    };

    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
  }

  private bindToggleButton(): void {
    const isTouchActive = (): boolean =>
      document.documentElement.classList.contains('is-touch-device') ||
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0;

    this.elements.toggleTouchButton.setAttribute(
      'aria-pressed',
      isTouchActive() ? 'true' : 'false'
    );

    this.elements.toggleTouchButton.addEventListener('click', () => {
      const currentlyVisible =
        this.touchOverride === 'show' || (this.touchOverride === 'auto' && isTouchActive());

      if (currentlyVisible) {
        this.touchOverride = 'hide';
        this.elements.touchControls.classList.remove('force-show');
        this.elements.touchControls.classList.add('force-hide');
        this.elements.toggleTouchButton.setAttribute('aria-pressed', 'false');
      } else {
        this.touchOverride = 'show';
        this.elements.touchControls.classList.remove('force-hide');
        this.elements.touchControls.classList.add('force-show');
        this.elements.toggleTouchButton.setAttribute('aria-pressed', 'true');
      }
    });
  }

  private bindWindowSafety(): void {
    const clearAll = (): void => {
      this.keysDown.clear();
      this.pointerRoles.clear();
      this.dpadPointerIds.clear();
      this.attackPointerIds.clear();
      this._state.attackHeld = false;
      this._state.attackReleased = false;
      this.elements.leftButton.classList.remove('is-pressed');
      this.elements.rightButton.classList.remove('is-pressed');
      this.elements.actionButton.classList.remove('is-pressed');
      this.elements.duelAttackButton?.classList.remove('is-pressed');
      this.elements.duelParryButton?.classList.remove('is-pressed');
      this.elements.duelDashButton?.classList.remove('is-pressed');
      this.elements.duelUltimateButton?.classList.remove('is-pressed');
      this.syncState();
    };

    window.addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearAll();
      }
    });
  }

  private vibrate(ms: number): void {
    try {
      if (typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore on browsers without vibration support or blocked haptics.
    }
  }

  private syncState(): void {
    const left =
      this.keysDown.has('ArrowLeft') ||
      this.keysDown.has('KeyA') ||
      this.hasPointerRole('left');
    const right =
      this.keysDown.has('ArrowRight') ||
      this.keysDown.has('KeyD') ||
      this.hasPointerRole('right');
    const interactHeld =
      this.keysDown.has('KeyE') ||
      this.keysDown.has('Space') ||
      this.keysDown.has('Enter') ||
      this.hasPointerRole('action');

    this._state.left = left;
    this._state.right = right;
    this._state.interactHeld = interactHeld;
  }

  private hasPointerRole(role: 'left' | 'right' | 'action'): boolean {
    for (const activeRole of this.pointerRoles.values()) {
      if (activeRole === role) {
        return true;
      }
    }
    return false;
  }

  private isInteractKey(code: string): boolean {
    return code === 'KeyE' || code === 'Space' || code === 'Enter';
  }

  private isAttackKey(code: string): boolean {
    return code === 'KeyJ' || code === 'Space';
  }

  private isMovementOrActionKey(code: string): boolean {
    return (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'KeyA' ||
      code === 'KeyD' ||
      code === 'KeyJ' ||
      code === 'KeyK' ||
      code === 'KeyL' ||
      code === 'KeyU' ||
      code === 'KeyC' ||
      this.isInteractKey(code)
    );
  }
}
