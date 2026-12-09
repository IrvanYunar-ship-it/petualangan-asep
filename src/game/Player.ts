import { Direction, InputState, PlayerState } from '../types';

export class Player implements PlayerState {
  public x: number;
  public y: number;
  public vx = 0;
  public facing: Direction = 'right';
  public speed = 112;
  public walkCycle = 0;
  public idleTime = 0;
  public isMoving = false;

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
  }

  public update(
    input: Readonly<InputState>,
    dt: number,
    minX: number,
    maxX: number,
    locked: boolean
  ): void {
    if (locked) {
      this.vx = 0;
      this.isMoving = false;
      this.idleTime += dt;
      return;
    }

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    if (dir !== 0) {
      this.vx = dir * this.speed;
      this.facing = dir > 0 ? 'right' : 'left';
      this.x = Math.max(minX, Math.min(maxX, this.x + this.vx * dt));
      this.isMoving = true;
      this.walkCycle += dt * 9.5;
      this.idleTime = 0;
    } else {
      this.vx = 0;
      this.isMoving = false;
      this.walkCycle = 0;
      this.idleTime += dt;
    }
  }
}
