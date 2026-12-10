import { AudioEngine } from '../engine/AudioEngine';
import { CgId, DialogueChoice, DialogueLine, PortraitId } from '../types';
import { AssetManager } from './AssetManager';

export interface DialogueElements {
  overlay: HTMLElement;
  box: HTMLElement;
  stageLeft: HTMLElement;
  stageLeftImg: HTMLImageElement;
  stageRight: HTMLElement;
  stageRightImg: HTMLImageElement;
  speaker: HTMLElement;
  role: HTMLElement;
  text: HTMLElement;
  nextHint: HTMLElement;
  choices: HTMLElement;
}

type StageSide = 'left' | 'right';

/**
 * Visual-novel style dialogue: large character illustrations slide in on the left/right,
 * the active speaker is lit and slightly forward while the other dims, plus a typewriter
 * text box and branching choices.
 */
export class DialogueManager {
  private readonly el: DialogueElements;
  private readonly assets: AssetManager;
  private readonly audio: AudioEngine;

  private queue: DialogueLine[] = [];
  private currentLine: DialogueLine | null = null;
  private onComplete: (() => void) | null = null;

  private charProgress = 0;
  private lastBlipChar = -1;
  private pauseTimer = 0;
  private isTyping = false;
  private selectedChoiceIndex = 0;
  private choiceButtons: HTMLButtonElement[] = [];
  private readonly slotPortrait: Record<StageSide, PortraitId | null> = { left: null, right: null };
  private onPortraitShown: ((portrait: PortraitId) => void) | null = null;
  private onCgBackdropChange: ((cg: CgId | 'clear' | null) => void) | null = null;
  private activeCgBackdrop: CgId | null = null;

  constructor(el: DialogueElements, assets: AssetManager, audio: AudioEngine) {
    this.el = el;
    this.assets = assets;
    this.audio = audio;

    this.el.overlay.addEventListener('click', (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('#dialogue-choices')) {
        return;
      }
      if (this.isActive) {
        this.audio.unlock();
        this.advanceOrComplete();
      }
    });
  }

  private isTouchDevice(): boolean {
    return document.documentElement.classList.contains('is-touch-device');
  }

  public get isActive(): boolean {
    return this.currentLine !== null;
  }

  public setOnPortraitShown(cb: (portrait: PortraitId) => void): void {
    this.onPortraitShown = cb;
  }

  public setOnCgBackdropChange(cb: (cg: CgId | 'clear' | null) => void): void {
    this.onCgBackdropChange = cb;
  }

  public start(lines: DialogueLine[], onComplete: () => void): void {
    if (lines.length === 0) {
      onComplete();
      return;
    }

    this.queue = [...lines];
    this.onComplete = onComplete;
    this.el.overlay.hidden = false;
    this.showNextLine();
  }

  public close(): void {
    this.queue = [];
    this.currentLine = null;
    this.onComplete = null;
    this.isTyping = false;
    this.choiceButtons = [];
    this.el.choices.innerHTML = '';
    this.el.choices.hidden = true;
    this.el.overlay.hidden = true;
    if (this.activeCgBackdrop) {
      this.activeCgBackdrop = null;
      this.onCgBackdropChange?.('clear');
    }
    this.clearStage();
  }

  private slotEls(side: StageSide): { slot: HTMLElement; img: HTMLImageElement } {
    return side === 'left'
      ? { slot: this.el.stageLeft, img: this.el.stageLeftImg }
      : { slot: this.el.stageRight, img: this.el.stageRightImg };
  }

  private clearStage(): void {
    for (const side of ['left', 'right'] as const) {
      const { slot, img } = this.slotEls(side);
      slot.classList.remove('is-visible', 'is-speaking', 'is-dim', 'is-bounce', 'is-shake', 'is-swap');
      img.removeAttribute('src');
      delete img.dataset.portrait;
      this.slotPortrait[side] = null;
    }
  }

  private placePortrait(side: StageSide, portrait: PortraitId, name: string): void {
    const { slot, img } = this.slotEls(side);
    const wasVisible = slot.classList.contains('is-visible');
    const changed = this.slotPortrait[side] !== portrait;

    if (changed) {
      img.src = this.assets.getPortraitUrl(portrait);
      img.alt = name;
      img.dataset.portrait = portrait;
      this.slotPortrait[side] = portrait;
      this.onPortraitShown?.(portrait);
    }

    if (!wasVisible) {
      // Force a reflow so the slide-in transition runs from its off-screen state.
      void slot.offsetWidth;
      slot.classList.add('is-visible');
    } else if (changed) {
      slot.classList.remove('is-swap');
      void slot.offsetWidth;
      slot.classList.add('is-swap');
    }
  }

  private updateStage(line: DialogueLine, side: 'left' | 'right' | 'center'): void {
    for (const s of ['left', 'right'] as const) {
      const { slot } = this.slotEls(s);
      const speaking = s === side;
      slot.classList.toggle('is-speaking', speaking);
      slot.classList.toggle('is-dim', !speaking);
      slot.classList.remove('is-bounce', 'is-shake');
      if (speaking) {
        void slot.offsetWidth;
        slot.classList.add('is-bounce');
        if (line.portrait && /marah|cemas|kalap|menangis|terluka/.test(line.portrait)) {
          slot.classList.add('is-shake');
        }
      }
    }
  }

  public update(dt: number): void {
    if (!this.currentLine || !this.isTyping) {
      return;
    }

    if (this.pauseTimer > 0) {
      this.pauseTimer = Math.max(0, this.pauseTimer - dt);
      return;
    }

    const fullText = this.currentLine.text;
    const prevCount = Math.floor(this.charProgress);
    this.charProgress = Math.min(fullText.length, this.charProgress + dt * 42);
    const nextCount = Math.floor(this.charProgress);

    if (nextCount > prevCount) {
      this.el.text.textContent = fullText.slice(0, nextCount);
      const ch = fullText[nextCount - 1];
      if (nextCount - this.lastBlipChar >= 3) {
        this.lastBlipChar = nextCount;
        if (ch && ch !== ' ') {
          this.audio.playTextBlip(this.currentLine.voicePitch ?? 'npc');
        }
      }
      if (ch === '.' || ch === '!' || ch === '?') {
        this.pauseTimer = 0.12;
      } else if (ch === ',') {
        this.pauseTimer = 0.06;
      }
    }

    if (nextCount >= fullText.length) {
      this.finishTyping();
    }
  }

  public advanceOrComplete(): void {
    if (!this.currentLine) {
      return;
    }

    if (this.isTyping) {
      this.finishTyping();
      return;
    }

    if (this.currentLine.choices && this.currentLine.choices.length > 0) {
      return;
    }

    this.audio.playUiClick();
    this.showNextLine();
  }

  public handleKey(code: string): boolean {
    if (!this.currentLine) {
      return false;
    }

    const choices = this.currentLine.choices;
    if (!this.isTyping && choices && choices.length > 0) {
      if (code === 'Digit1' && choices[0]) {
        this.pickChoice(choices[0]);
        return true;
      }
      if (code === 'Digit2' && choices[1]) {
        this.pickChoice(choices[1]);
        return true;
      }
      if (code === 'Digit3' && choices[2]) {
        this.pickChoice(choices[2]);
        return true;
      }
      if (code === 'ArrowUp' || code === 'KeyW') {
        this.focusChoice((this.selectedChoiceIndex - 1 + choices.length) % choices.length);
        return true;
      }
      if (code === 'ArrowDown' || code === 'KeyS') {
        this.focusChoice((this.selectedChoiceIndex + 1) % choices.length);
        return true;
      }
      if (code === 'Enter' || code === 'Space' || code === 'KeyE') {
        const active = choices[this.selectedChoiceIndex] ?? choices[0];
        if (active) {
          this.pickChoice(active);
        }
        return true;
      }
    }

    if (code === 'Space' || code === 'Enter' || code === 'KeyE') {
      this.advanceOrComplete();
      return true;
    }

    return false;
  }

  private showNextLine(): void {
    const next = this.queue.shift();
    if (!next) {
      const done = this.onComplete;
      this.close();
      done?.();
      return;
    }

    this.currentLine = next;
    if (next.cgBackdrop) {
      if (next.cgBackdrop === 'clear') {
        this.activeCgBackdrop = null;
        this.onCgBackdropChange?.('clear');
      } else {
        this.activeCgBackdrop = next.cgBackdrop;
        this.onCgBackdropChange?.(next.cgBackdrop);
      }
    }
    next.onEnter?.();

    const side = next.side ?? (next.portrait ? 'left' : 'center');
    this.el.overlay.classList.remove('side-left', 'side-right', 'side-center');
    this.el.overlay.classList.add(`side-${side}`);

    if (next.portrait && side !== 'center') {
      this.placePortrait(side, next.portrait, next.speaker);
    }
    this.updateStage(next, side);

    this.el.speaker.textContent = next.speaker;
    this.el.role.textContent = next.roleTitle ?? '';
    this.el.role.hidden = !next.roleTitle;

    this.charProgress = 0;
    this.lastBlipChar = -1;
    this.pauseTimer = 0;
    this.isTyping = true;
    this.el.text.textContent = '';
    this.el.nextHint.textContent = this.isTouchDevice() ? 'TAP ▸' : 'TAP / [E]';
    this.el.nextHint.hidden = false;
    this.el.choices.innerHTML = '';
    this.el.choices.hidden = true;
    this.choiceButtons = [];
  }

  private finishTyping(): void {
    if (!this.currentLine) {
      return;
    }
    this.isTyping = false;
    this.charProgress = this.currentLine.text.length;
    this.el.text.textContent = this.currentLine.text;

    const choices = this.currentLine.choices;
    if (choices && choices.length > 0) {
      this.el.nextHint.hidden = true;
      this.renderChoices(choices);
    } else {
      this.el.nextHint.hidden = false;
      if (this.isTouchDevice()) {
        this.el.nextHint.textContent =
          this.queue.length > 0 ? 'TAP LANJUT ▾' : 'TAP SELESAI ✦';
      } else {
        this.el.nextHint.textContent = this.queue.length > 0 ? 'LANJUT [E] ▾' : 'SELESAI [E] ✦';
      }
    }
  }

  private renderChoices(choices: DialogueChoice[]): void {
    this.el.choices.innerHTML = '';
    this.el.choices.hidden = false;
    this.choiceButtons = [];
    this.selectedChoiceIndex = 0;

    choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dialogue-choice-btn';
      if (choice.id === 'ending_c') {
        btn.classList.add('is-true-ending');
      }
      if (idx === 0) {
        btn.classList.add('is-selected');
      }

      const keySpan = document.createElement('span');
      keySpan.className = 'choice-key';
      keySpan.textContent = `${idx + 1}`;

      const body = document.createElement('span');
      body.className = 'choice-body';

      const mainText = document.createElement('span');
      mainText.className = 'choice-text';
      mainText.textContent = choice.text;
      body.appendChild(mainText);

      if (choice.sublabel) {
        const sub = document.createElement('span');
        sub.className = 'choice-sub';
        sub.textContent = choice.sublabel;
        body.appendChild(sub);
      }

      btn.append(keySpan, body);
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.audio.unlock();
        this.pickChoice(choice);
      });

      this.el.choices.appendChild(btn);
      this.choiceButtons.push(btn);
    });
  }

  private focusChoice(index: number): void {
    this.selectedChoiceIndex = index;
    this.audio.playUiClick();
    this.choiceButtons.forEach((btn, idx) => {
      btn.classList.toggle('is-selected', idx === index);
    });
  }

  private pickChoice(choice: DialogueChoice): void {
    if (!this.currentLine) {
      return;
    }
    this.audio.playChoiceConfirm();
    choice.onSelect?.();

    if (choice.nextLines && choice.nextLines.length > 0) {
      this.queue = [...choice.nextLines, ...this.queue];
    }

    this.el.choices.innerHTML = '';
    this.el.choices.hidden = true;
    this.choiceButtons = [];
    this.showNextLine();
  }
}
