import { Direction, InputState, PlayerState } from '../types';

export class Player implements PlayerState {
  public x: number;
  public y: number;
  public vx = 0;
  public facing: Direction = 'right';
  public speed = 88;
  public walkCycle = 0;
  public idleTime = 0;
  public isMoving = false;
  private lastStepIndex = 0;
  private footstepReady = false;

  constructor(spawnX: number, groundY: number, facing: Direction = 'right') {
    this.x = spawnX;
    this.y = groundY;
    this.facing = facing;
  }

  public place(x: number, y: number, facing: Direction): void {
    this.x = x;
    this.y = y;
    this.facing = facing;
    this.vx = 0;
    this.isMoving = false;
    this.walkCycle = 0;
    this.idleTime = 0;
    this.lastStepIndex = 0;
    this.footstepReady = false;
  }

  public consumeFootstep(): boolean {
    if (!this.footstepReady) {
      return false;
    }
    this.footstepReady = false;
    return true;
  }

  public update(
    input: Readonly<InputState>,
    dt: number,
    minX: number,
    maxX: number,
    locked: boolean
  ): void {
    const dir = locked ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const targetVx = dir * this.speed;
    const accel = dir !== 0 ? 420 : 360;

    if (this.vx < targetVx) {
      this.vx = Math.min(targetVx, this.vx + accel * dt);
    } else if (this.vx > targetVx) {
      this.vx = Math.max(targetVx, this.vx - accel * dt);
    }

    if (dir !== 0) {
      this.facing = dir > 0 ? 'right' : 'left';
    }

    if (Math.abs(this.vx) > 4) {
      this.x = Math.max(minX, Math.min(maxX, this.x + this.vx * dt));
      this.isMoving = true;
      this.walkCycle += dt * (7.5 * (Math.abs(this.vx) / this.speed));
      this.idleTime = 0;
      const stepIndex = Math.floor(this.walkCycle / Math.PI);
      if (stepIndex !== this.lastStepIndex) {
        this.lastStepIndex = stepIndex;
        this.footstepReady = true;
      }
    } else {
      this.vx = 0;
      this.isMoving = false;
      this.walkCycle = 0;
      this.lastStepIndex = 0;
      this.idleTime += dt;
    }
  }
}
