import { Direction } from '../types';

export const VIEW_WIDTH = 480;
export const VIEW_HEIGHT = 270;

export class Camera {
  public x = 0;
  public y = 0;
  public zoom = 1;

  private shakeIntensity = 0;
  private shakeTimer = 0;
  private shakeDuration = 0;

  private kickX = 0;
  private kickY = 0;

  private targetZoom = 1;
  private zoomHoldTimer = 0;

  public follow(targetX: number, facing: Direction, worldWidth: number, dt: number, damping = 5.8): void {
    const lookAhead = facing === 'right' ? 30 : -30;
    const maxCamX = Math.max(0, worldWidth - VIEW_WIDTH);
    const desiredX = Math.max(0, Math.min(maxCamX, targetX + lookAhead - VIEW_WIDTH / 2));

    const lerpFactor = 1 - Math.exp(-damping * dt);
    this.x += (desiredX - this.x) * lerpFactor;

    if (Math.abs(desiredX - this.x) < 0.15) {
      this.x = desiredX;
    }

    this.updateJuice(dt);
  }

  /** Smoothly pans and gently zooms toward a focal point during in-world dialogue. */
  public focusPoint(worldX: number, worldWidth: number, zoom: number, dt: number): void {
    const maxCamX = Math.max(0, worldWidth - VIEW_WIDTH);
    const desiredX = Math.max(0, Math.min(maxCamX, worldX - VIEW_WIDTH / 2));
    const lerpFactor = 1 - Math.exp(-4.5 * dt);
    this.x += (desiredX - this.x) * lerpFactor;
    this.targetZoom = zoom;
    this.zoomHoldTimer = 0.05;
    this.updateJuice(dt);
  }

  public snap(targetX: number, worldWidth: number): void {
    const maxCamX = Math.max(0, worldWidth - VIEW_WIDTH);
    this.x = Math.max(0, Math.min(maxCamX, targetX - VIEW_WIDTH / 2));
    this.y = 0;
    this.zoom = 1;
    this.targetZoom = 1;
    this.zoomHoldTimer = 0;
    this.kickX = 0;
    this.kickY = 0;
  }

  public shake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(0.01, duration);
    this.shakeTimer = Math.max(this.shakeTimer, this.shakeDuration);
  }

  /** Directional camera kick along the strike vector (pixels). */
  public kick(dx: number, dy = 0): void {
    this.kickX += dx;
    this.kickY += dy;
  }

  /** Brief micro-zoom (e.g. 1.08 on Riposte, 1.12 on Jurus Penentu) that eases back to 1.0. */
  public pulseZoom(scale: number, holdDuration: number): void {
    this.targetZoom = Math.max(this.targetZoom, scale);
    this.zoomHoldTimer = Math.max(this.zoomHoldTimer, holdDuration);
  }

  public getOffset(): { x: number; y: number } {
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const progress = this.shakeTimer / this.shakeDuration;
      const magnitude = this.shakeIntensity * progress;
      shakeX = Math.round((Math.random() * 2 - 1) * magnitude);
      shakeY = Math.round((Math.random() * 2 - 1) * magnitude);
    }

    return {
      x: Math.round(this.x + this.kickX) + shakeX,
      y: Math.round(this.y + this.kickY) + shakeY
    };
  }

  private updateJuice(dt: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer <= 0) {
        this.shakeIntensity = 0;
      }
    }

    const kickDecay = Math.exp(-18 * dt);
    this.kickX *= kickDecay;
    this.kickY *= kickDecay;
    if (Math.abs(this.kickX) < 0.08) {
      this.kickX = 0;
    }
    if (Math.abs(this.kickY) < 0.08) {
      this.kickY = 0;
    }

    if (this.zoomHoldTimer > 0) {
      this.zoomHoldTimer = Math.max(0, this.zoomHoldTimer - dt);
      if (this.zoomHoldTimer <= 0) {
        this.targetZoom = 1;
      }
    }
    const zoomRate = this.targetZoom > this.zoom ? 14 : 6.5;
    this.zoom += (this.targetZoom - this.zoom) * (1 - Math.exp(-zoomRate * dt));
    if (Math.abs(this.zoom - 1) < 0.001 && this.targetZoom === 1) {
      this.zoom = 1;
    }
  }
}
