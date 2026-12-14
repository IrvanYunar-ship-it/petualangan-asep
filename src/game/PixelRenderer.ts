import { VIEW_HEIGHT, VIEW_WIDTH } from '../engine/Camera';
import {
  AfterimageGhost,
  AmbientParticle,
  BattleSheetId,
  BattleVfxState,
  CharacterVisualId,
  CutsceneActor,
  Direction,
  DroppedProp,
  InteractiveProp,
  LocationDef,
  LocationId,
  NpcEntity,
  PlayerState,
  PortalDef,
  SlashEffect,
  SpriteAnimFrame,
  SpritePose
} from '../types';

export interface SpriteRegistry {
  getCharacterSprite?(visual: CharacterVisualId, pose?: SpritePose): HTMLImageElement | undefined;
  getBattleSheet?(sheetId: BattleSheetId): HTMLImageElement | undefined;
  getLocationBackground?(locationId: LocationId): HTMLImageElement | undefined;
  getEndingAHillBackground?(): HTMLImageElement | undefined;
}

export interface RenderContextData {
  location: LocationDef;
  player: PlayerState;
  cameraX: number;
  cameraY: number;
  cameraZoom?: number;
  time: number;
  particles: readonly AmbientParticle[];
  nearestNpc: NpcEntity | null;
  nearestProp?: InteractiveProp | null;
  inspectedPropIds?: ReadonlySet<string>;
  nearestPortal: PortalDef | null;
  transitionAlpha: number;
  hidePrompts?: boolean;
  vfx?: BattleVfxState;
}

export class PixelRenderer {
  private ctx: CanvasRenderingContext2D;
  private readonly spriteRegistry?: SpriteRegistry;
  private readonly tintCanvas: HTMLCanvasElement = document.createElement('canvas');
  private readonly spriteBottomPad = new WeakMap<HTMLImageElement, number>();

  constructor(ctx: CanvasRenderingContext2D, spriteRegistry?: SpriteRegistry) {
    this.ctx = ctx;
    this.spriteRegistry = spriteRegistry;
    this.tintCanvas.width = 112;
    this.tintCanvas.height = 112;
    this.ctx.imageSmoothingEnabled = false;
  }

  public render(data: RenderContextData): void {
    const { ctx } = this;
    ctx.imageSmoothingEnabled = false;

    const camX = Math.floor(data.cameraX);
    const camY = Math.floor(data.cameraY);
    const zoom = data.cameraZoom ?? 1;
    const useZoom = zoom > 1.001 && (!data.vfx || data.vfx.customScene === 'none');

    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    if (useZoom) {
      ctx.save();
      const pivotX = VIEW_WIDTH * 0.5;
      const pivotY = VIEW_HEIGHT * 0.68;
      ctx.translate(pivotX, pivotY);
      ctx.scale(zoom, zoom);
      ctx.translate(-pivotX, -pivotY);
    }

    const vfx = data.vfx;
    if (vfx && (vfx.customScene === 'ending_a_hill' || vfx.customScene === 'ending_a_hill_gaze')) {
      this.drawEndingAHillScene(data.time, vfx);
    } else if (vfx && vfx.customScene === 'ending_a_pan') {
      this.drawEndingAVerticalPanScene(data.time, vfx);
    } else if (vfx && vfx.customScene === 'ending_b_tragedy') {
      this.drawEndingBTragedyScene(data.time);
    } else if (vfx && vfx.customScene === 'ending_b_pan') {
      this.drawEndingBVerticalPanScene(data.time, vfx);
    } else if (vfx && vfx.customScene === 'ending_c_pan') {
      this.drawEndingCVerticalPanScene(data.time, vfx);
    } else {
      const customBg = this.spriteRegistry?.getLocationBackground?.(data.location.id);
      this.drawBackground(data.location, camX, data.time);
      if (!customBg || customBg.height < VIEW_HEIGHT) {
        const floorY = customBg && customBg.height < VIEW_HEIGHT ? customBg.height : data.location.groundY;
        this.drawFloor(data.location, camX, floorY);
      }

      if (vfx) {
        this.drawBattleFloorVfx(vfx, camX, camY, data.location.groundY - camY, data.time);
      }

      if (vfx?.actorOverrides) {
        for (const actor of vfx.actorOverrides) {
          if (actor.hidden) {
            continue;
          }
          this.drawActor(actor, camX, data.location.groundY - camY, data.time);
        }
      } else {
        // Draw interactive props behind NPCs & player
        if (data.location.props) {
          for (const prop of data.location.props) {
            const propX = Math.floor(prop.x - camX);
            if (propX < -52 || propX > VIEW_WIDTH + 52) {
              continue;
            }
            const inspected = Boolean(data.inspectedPropIds?.has(prop.id));
            this.drawInteractiveProp(
              prop,
              propX,
              data.location.groundY - camY,
              data.time,
              inspected,
              data.nearestProp?.id === prop.id
            );
          }
        }

        // Draw NPCs first, then player so Asep walks cleanly in the foreground plane
        for (const npc of data.location.npcs) {
          if (npc.hidden) {
            continue;
          }
          const screenX = Math.floor(npc.x - camX);
          if (screenX < -48 || screenX > VIEW_WIDTH + 48) {
            continue;
          }
          if (!data.hidePrompts) {
            this.drawNpcLabel(
              npc,
              screenX,
              data.location.groundY - camY,
              data.nearestNpc?.id === npc.id
            );
          }
          this.drawCharacter(
            npc.visual,
            screenX,
            data.location.groundY - camY,
            npc.facing,
            false,
            0,
            data.time,
            undefined,
            false,
            (npc.x * 0.037) % 4
          );
        }

        const playerScreenX = Math.floor(data.player.x - camX);
        this.drawCharacter(
          'asep',
          playerScreenX,
          Math.floor(data.player.y - camY),
          data.player.facing,
          data.player.isMoving,
          data.player.walkCycle,
          data.time
        );
      }

      this.drawParticles(data.particles, camX, camY, data.time);
      this.drawForegroundAtmosphere(data.location, camX, data.time);

      if (!data.hidePrompts && !vfx?.active) {
        this.drawPrompts(data, camX, camY);
      }
    }

    if (vfx) {
      this.drawBattleWorldVfx(vfx, camX, camY, data.time);
    }

    if (useZoom) {
      ctx.restore();
    }

    if (vfx) {
      this.drawBattleScreenVfx(vfx, data.time);
    }

    if (data.transitionAlpha > 0) {
      ctx.fillStyle = `rgba(7, 6, 11, ${Math.min(1, Math.max(0, data.transitionAlpha))})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }
  }

  private drawBackground(location: LocationDef, camX: number, time: number): void {
    const customBg = this.spriteRegistry?.getLocationBackground?.(location.id);
    if (customBg) {
      this.drawCustomBackground(customBg, location, camX, time);
      return;
    }

    switch (location.id) {
      case 'alun_alun':
        this.drawAlunAlunBg(location, camX, time);
        break;
      case 'taman_istana':
        this.drawTamanIstanaBg(location, camX, time);
        break;
      case 'koridor_istana':
        this.drawKoridorIstanaBg(location, camX, time);
        break;
      case 'balairung':
        this.drawBalairungBg(location, camX, time);
        break;
    }
  }

  private drawCustomBackground(
    bg: HTMLImageElement,
    location: LocationDef,
    camX: number,
    time: number
  ): void {
    const { ctx } = this;
    const maxCam = Math.max(1, location.worldWidth - VIEW_WIDTH);
    const pan = Math.max(0, Math.min(1, camX / maxCam));
    const drawX = -Math.floor(pan * Math.max(0, bg.width - VIEW_WIDTH));
    const drawHeight = bg.height >= VIEW_HEIGHT ? VIEW_HEIGHT : bg.height;

    ctx.drawImage(bg, drawX, 0, bg.width, drawHeight);

    // Subtle location-specific animated atmosphere so every scene feels alive
    if (location.id === 'alun_alun') {
      const pulse = 0.035 + Math.sin(time * 2.2) * 0.015;
      ctx.fillStyle = `rgba(255, 186, 110, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, drawHeight);
    } else if (location.id === 'taman_istana') {
      const pulse = 0.04 + Math.sin(time * 1.9) * 0.018;
      ctx.fillStyle = `rgba(210, 150, 195, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, drawHeight);
    } else if (location.id === 'koridor_istana') {
      const pulse = 0.05 + Math.sin(time * 6.4) * 0.022;
      ctx.fillStyle = `rgba(255, 156, 68, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, drawHeight);
    } else if (location.id === 'balairung') {
      const pulse = 0.06 + Math.sin(time * 7.5) * 0.025;
      ctx.fillStyle = `rgba(255, 168, 72, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, drawHeight);
    }

    // Soft 10px bottom blend into the procedural floor plane when bg doesn't cover full height
    if (drawHeight < VIEW_HEIGHT) {
      const blend = ctx.createLinearGradient(0, drawHeight - 10, 0, drawHeight);
      blend.addColorStop(0, 'rgba(18, 11, 20, 0)');
      blend.addColorStop(1, 'rgba(18, 11, 20, 0.42)');
      ctx.fillStyle = blend;
      ctx.fillRect(0, drawHeight - 10, VIEW_WIDTH, 10);
    }
  }

  private drawAlunAlunBg(location: LocationDef, camX: number, time: number): void {
    const { ctx } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, location.groundY);
    sky.addColorStop(0, '#362749');
    sky.addColorStop(0.42, '#7d3e49');
    sky.addColorStop(0.78, '#c96f45');
    sky.addColorStop(1, '#e8a85c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, location.groundY);

    // Low warm sun disc
    const sunX = Math.floor(370 - camX * 0.08);
    ctx.fillStyle = 'rgba(255, 223, 152, 0.25)';
    ctx.fillRect(sunX - 24, 96, 48, 48);
    ctx.fillStyle = '#ffdc8a';
    ctx.fillRect(sunX - 14, 106, 28, 28);

    // Far layer (0.2x): Nusantara mountains & distant royal roof silhouettes
    const farOffset = Math.floor(camX * 0.2);
    ctx.fillStyle = '#4c2c44';
    for (let x = -120; x < VIEW_WIDTH + 200; x += 140) {
      const mx = x - (farOffset % 140);
      ctx.beginPath();
      ctx.moveTo(mx, location.groundY - 40);
      ctx.lineTo(mx + 65, location.groundY - 102);
      ctx.lineTo(mx + 140, location.groundY - 40);
      ctx.closePath();
      ctx.fill();
    }

    // Distant candi & palace spires
    ctx.fillStyle = '#3a2238';
    for (let x = 40; x < location.worldWidth; x += 260) {
      const sx = Math.floor(x - farOffset);
      ctx.fillRect(sx, location.groundY - 82, 46, 82);
      ctx.fillRect(sx + 8, location.groundY - 104, 30, 22);
      ctx.fillRect(sx + 16, location.groundY - 122, 14, 18);
      ctx.fillRect(sx + 21, location.groundY - 134, 4, 12);
    }

    // Mid layer (0.55x): Town walls & cypress/banyan silhouettes
    const midOffset = Math.floor(camX * 0.55);
    ctx.fillStyle = '#2d1c2e';
    ctx.fillRect(0, location.groundY - 48, VIEW_WIDTH, 48);
    for (let x = 0; x < location.worldWidth; x += 84) {
      const bx = Math.floor(x - midOffset);
      ctx.fillRect(bx + 12, location.groundY - 72, 22, 24);
      ctx.fillRect(bx + 16, location.groundY - 82, 14, 10);
      ctx.fillStyle = '#3c2539';
      ctx.fillRect(bx + 50, location.groundY - 62, 28, 14);
      ctx.fillStyle = '#2d1c2e';
    }

    // Near layer (1.0x): Market pendopo stalls, swaying banners & palace gate at right
    const stallXs = [190, 440, 670];
    for (const wx of stallXs) {
      const sx = Math.floor(wx - camX);
      // Timber posts
      ctx.fillStyle = '#3b241c';
      ctx.fillRect(sx - 34, location.groundY - 58, 5, 58);
      ctx.fillRect(sx + 29, location.groundY - 58, 5, 58);
      // Pendopo roof
      ctx.fillStyle = '#703227';
      ctx.fillRect(sx - 44, location.groundY - 68, 88, 10);
      ctx.fillStyle = '#8f4431';
      ctx.fillRect(sx - 36, location.groundY - 76, 72, 8);
      // Warm stall cloth
      ctx.fillStyle = '#b97e48';
      ctx.fillRect(sx - 28, location.groundY - 22, 56, 22);
      ctx.fillStyle = '#d4a36a';
      ctx.fillRect(sx - 26, location.groundY - 22, 52, 4);

      // Hanging lantern
      const sway = Math.round(Math.sin(time * 2.4 + wx * 0.03));
      ctx.fillStyle = '#241715';
      ctx.fillRect(sx + sway, location.groundY - 58, 1, 7);
      ctx.fillStyle = 'rgba(255, 198, 92, 0.25)';
      ctx.fillRect(sx - 6 + sway, location.groundY - 52, 13, 13);
      ctx.fillStyle = '#ffd573';
      ctx.fillRect(sx - 2 + sway, location.groundY - 50, 5, 7);
    }

    // Royal garden gate on the far right (leads to Taman Istana)
    const gateX = Math.floor(895 - camX);
    ctx.fillStyle = '#36222c';
    ctx.fillRect(gateX - 18, location.groundY - 108, 22, 108);
    ctx.fillRect(gateX + 28, location.groundY - 108, 22, 108);
    ctx.fillStyle = '#543542';
    ctx.fillRect(gateX - 24, location.groundY - 118, 80, 12);
    ctx.fillStyle = '#c49245';
    ctx.fillRect(gateX - 14, location.groundY - 112, 60, 3);
  }

  private drawTamanIstanaBg(location: LocationDef, camX: number, time: number): void {
    const { ctx } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, location.groundY);
    sky.addColorStop(0, '#181830');
    sky.addColorStop(0.45, '#3b2b4e');
    sky.addColorStop(0.82, '#8b4e5a');
    sky.addColorStop(1, '#c9785d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, location.groundY);

    // Crescent moon & faint stars
    const moonX = Math.floor(390 - camX * 0.06);
    ctx.fillStyle = '#f8ebc2';
    ctx.fillRect(moonX, 34, 14, 14);
    ctx.fillStyle = '#221d3b';
    ctx.fillRect(moonX + 4, 32, 12, 12);

    ctx.fillStyle = 'rgba(255, 240, 210, 0.55)';
    for (let i = 0; i < 16; i++) {
      const sx = ((i * 73 + 20) % VIEW_WIDTH);
      const sy = 14 + ((i * 29) % 72);
      ctx.fillRect(sx, sy, 1, 1);
    }

    // Far layer (0.2x): Distant palace pavilions & tree line
    const farOffset = Math.floor(camX * 0.2);
    ctx.fillStyle = '#261e39';
    ctx.fillRect(0, location.groundY - 62, VIEW_WIDTH, 62);
    for (let x = 20; x < location.worldWidth; x += 210) {
      const px = Math.floor(x - farOffset);
      ctx.fillRect(px, location.groundY - 96, 68, 34);
      ctx.fillRect(px + 14, location.groundY - 112, 40, 16);
      ctx.fillRect(px + 29, location.groundY - 124, 10, 12);
    }

    // Mid layer (0.55x): Garden hedge & frangipani/banyan silhouettes
    const midOffset = Math.floor(camX * 0.55);
    ctx.fillStyle = '#1b262c';
    ctx.fillRect(0, location.groundY - 36, VIEW_WIDTH, 36);
    for (let x = 30; x < location.worldWidth; x += 155) {
      const tx = Math.floor(x - midOffset);
      ctx.fillStyle = '#231a29';
      ctx.fillRect(tx + 18, location.groundY - 90, 10, 90);
      ctx.fillStyle = '#223136';
      ctx.fillRect(tx - 6, location.groundY - 116, 58, 30);
      ctx.fillRect(tx + 4, location.groundY - 128, 38, 14);
    }

    // Near layer (1.0x): Reflective lotus pond, stone lanterns, and gazebo near Surni
    const pondStart = Math.floor(390 - camX);
    const pondWidth = 280;
    ctx.fillStyle = '#212c42';
    ctx.fillRect(pondStart, location.groundY - 16, pondWidth, 16);
    ctx.fillStyle = 'rgba(201, 120, 93, 0.36)';
    const shimmer = Math.floor(Math.sin(time * 2) * 3);
    ctx.fillRect(pondStart + 26 + shimmer, location.groundY - 12, 74, 3);
    ctx.fillRect(pondStart + 142 - shimmer, location.groundY - 8, 92, 2);

    // Lotus pads
    ctx.fillStyle = '#2f5c4b';
    ctx.fillRect(pondStart + 44, location.groundY - 14, 16, 3);
    ctx.fillRect(pondStart + 188, location.groundY - 13, 18, 3);
    ctx.fillStyle = '#ebbfd1';
    ctx.fillRect(pondStart + 50, location.groundY - 17, 5, 3);

    // Stone lanterns
    const lanternXs = [150, 355, 695];
    for (const lx of lanternXs) {
      const sx = Math.floor(lx - camX);
      ctx.fillStyle = '#4c4654';
      ctx.fillRect(sx - 4, location.groundY - 34, 8, 34);
      ctx.fillRect(sx - 7, location.groundY - 46, 14, 12);
      ctx.fillRect(sx - 9, location.groundY - 50, 18, 4);
      const glow = 0.28 + Math.sin(time * 4 + lx) * 0.06;
      ctx.fillStyle = `rgba(255, 200, 112, ${glow.toFixed(2)})`;
      ctx.fillRect(sx - 10, location.groundY - 49, 20, 18);
      ctx.fillStyle = '#ffe094';
      ctx.fillRect(sx - 3, location.groundY - 43, 6, 6);
    }

    // Candi Bentar entrance on left & Palace Corridor portal on right
    const leftGateX = Math.floor(16 - camX);
    ctx.fillStyle = '#2e2736';
    ctx.fillRect(leftGateX, location.groundY - 86, 18, 86);

    const rightPortalX = Math.floor(878 - camX);
    ctx.fillStyle = '#292033';
    ctx.fillRect(rightPortalX, location.groundY - 120, 42, 120);
    ctx.fillStyle = '#14101d';
    ctx.fillRect(rightPortalX + 8, location.groundY - 88, 26, 88);
    ctx.fillStyle = '#c49245';
    ctx.fillRect(rightPortalX + 4, location.groundY - 94, 34, 4);
  }

  private drawKoridorIstanaBg(location: LocationDef, camX: number, time: number): void {
    const { ctx } = this;
    // Deep indigo-charcoal interior walls
    const wall = ctx.createLinearGradient(0, 0, 0, location.groundY);
    wall.addColorStop(0, '#0d0c18');
    wall.addColorStop(0.55, '#191729');
    wall.addColorStop(1, '#241e33');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VIEW_WIDTH, location.groundY);

    // Ornate ceiling beam
    ctx.fillStyle = '#120e1a';
    ctx.fillRect(0, 0, VIEW_WIDTH, 26);
    ctx.fillStyle = '#6e4e2a';
    ctx.fillRect(0, 26, VIEW_WIDTH, 3);

    // Far layer (0.2x): Subtle background wall paneling
    const farOffset = Math.floor(camX * 0.2);
    ctx.fillStyle = '#201c31';
    for (let x = 0; x < location.worldWidth; x += 64) {
      const px = Math.floor(x - (farOffset % 64));
      ctx.fillRect(px + 8, 36, 48, location.groundY - 44);
    }

    // Mid layer (0.55x): Moonlit arched windows casting cool shafts
    const midOffset = Math.floor(camX * 0.55);
    for (let x = 90; x < location.worldWidth; x += 210) {
      const wx = Math.floor(x - midOffset);
      // Window frame
      ctx.fillStyle = '#11101d';
      ctx.fillRect(wx - 22, 52, 44, 96);
      ctx.fillStyle = '#28365c';
      ctx.fillRect(wx - 18, 56, 36, 88);
      ctx.fillStyle = '#4e68a1';
      ctx.fillRect(wx - 10, 64, 20, 56);
      // Cool moonlight shaft
      ctx.fillStyle = 'rgba(116, 150, 224, 0.08)';
      ctx.beginPath();
      ctx.moveTo(wx - 16, 144);
      ctx.lineTo(wx + 16, 144);
      ctx.lineTo(wx + 48, location.groundY);
      ctx.lineTo(wx - 6, location.groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Near layer (1.0x): Tall carved Nusantara timber pillars (soko guru) & flickering wall torches
    for (let x = 130; x < location.worldWidth; x += 170) {
      const px = Math.floor(x - camX);
      // Pillar
      ctx.fillStyle = '#2d1c1b';
      ctx.fillRect(px - 10, 28, 20, location.groundY - 28);
      ctx.fillStyle = '#422823';
      ctx.fillRect(px - 6, 28, 12, location.groundY - 28);
      // Gold carving trim
      ctx.fillStyle = '#9c7235';
      ctx.fillRect(px - 12, 30, 24, 5);
      ctx.fillRect(px - 12, location.groundY - 12, 24, 12);

      // Wall torch next to pillar
      const tx = px + 26;
      ctx.fillStyle = '#3a2a24';
      ctx.fillRect(tx - 2, 108, 4, 16);
      const flicker = Math.sin(time * 12 + x) > 0 ? 1 : 0;
      ctx.fillStyle = 'rgba(255, 162, 64, 0.22)';
      ctx.fillRect(tx - 16 - flicker, 86 - flicker, 32 + flicker * 2, 32 + flicker * 2);
      ctx.fillStyle = '#ff8c38';
      ctx.fillRect(tx - 4, 98 - flicker, 8, 10 + flicker);
      ctx.fillStyle = '#ffe580';
      ctx.fillRect(tx - 2, 101, 4, 6);
    }

    // Heavy Balairung double door at right end
    const doorX = Math.floor(896 - camX);
    ctx.fillStyle = '#4a2326';
    ctx.fillRect(doorX, location.groundY - 126, 52, 126);
    ctx.fillStyle = '#b5843c';
    ctx.fillRect(doorX + 4, location.groundY - 122, 44, 4);
    ctx.fillRect(doorX + 24, location.groundY - 122, 4, 122);
    ctx.fillRect(doorX + 18, location.groundY - 64, 4, 8);
    ctx.fillRect(doorX + 30, location.groundY - 64, 4, 8);
  }

  private drawBalairungBg(location: LocationDef, camX: number, time: number): void {
    const { ctx } = this;
    const wall = ctx.createLinearGradient(0, 0, 0, location.groundY);
    wall.addColorStop(0, '#120b16');
    wall.addColorStop(0.5, '#241422');
    wall.addColorStop(1, '#311a26');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VIEW_WIDTH, location.groundY);

    // Grand vaulted ceiling trim
    ctx.fillStyle = '#180d18';
    ctx.fillRect(0, 0, VIEW_WIDTH, 24);
    ctx.fillStyle = '#c49342';
    ctx.fillRect(0, 24, VIEW_WIDTH, 3);

    // Mid layer (0.55x): Tall moonlit royal arch window behind center hall
    const winX = Math.floor(430 - camX * 0.55);
    ctx.fillStyle = '#171c36';
    ctx.fillRect(winX - 48, 38, 96, 126);
    ctx.fillStyle = '#33487d';
    ctx.fillRect(winX - 40, 46, 80, 114);
    ctx.fillStyle = '#607ec2';
    ctx.fillRect(winX - 24, 56, 48, 72);
    // Window mullions
    ctx.fillStyle = '#1a111d';
    ctx.fillRect(winX - 2, 44, 4, 118);
    ctx.fillRect(winX - 42, 98, 84, 4);

    // Near layer (1.0x): Maroon-gold royal banners & grand gold-trimmed pillars
    for (let x = 110; x < location.worldWidth - 180; x += 150) {
      const px = Math.floor(x - camX);
      // Pillar
      ctx.fillStyle = '#301b20';
      ctx.fillRect(px - 12, 27, 24, location.groundY - 27);
      ctx.fillStyle = '#47272c';
      ctx.fillRect(px - 8, 27, 16, location.groundY - 27);
      ctx.fillStyle = '#d19f47';
      ctx.fillRect(px - 14, 29, 28, 6);
      ctx.fillRect(px - 14, location.groundY - 14, 28, 14);

      // Royal maroon-gold banner
      const bx = px + 44;
      ctx.fillStyle = '#6b1925';
      ctx.fillRect(bx - 12, 42, 24, 86);
      ctx.fillStyle = '#d4a348';
      ctx.fillRect(bx - 12, 42, 24, 3);
      ctx.fillRect(bx - 4, 62, 8, 22);
      ctx.fillRect(bx - 8, 68, 16, 6);

      // Brazier / torch glow
      const flicker = Math.sin(time * 10 + x) > 0 ? 1 : 0;
      ctx.fillStyle = 'rgba(255, 174, 72, 0.24)';
      ctx.fillRect(px - 22, 118 - flicker, 20, 22);
      ctx.fillStyle = '#ff9a3d';
      ctx.fillRect(px - 16, 124 - flicker, 8, 9);
      ctx.fillStyle = '#ffe98a';
      ctx.fillRect(px - 14, 127, 4, 5);
    }

    // Stepped throne / engagement altar dais on the right
    const daisX = Math.floor(670 - camX);
    ctx.fillStyle = '#47232c';
    ctx.fillRect(daisX, location.groundY - 12, 165, 12);
    ctx.fillStyle = '#5e2d37';
    ctx.fillRect(daisX + 18, location.groundY - 22, 130, 10);
    ctx.fillStyle = '#d4a348';
    ctx.fillRect(daisX, location.groundY - 12, 165, 2);
    ctx.fillRect(daisX + 18, location.groundY - 22, 130, 2);

    // Royal canopy & throne silhouette
    ctx.fillStyle = '#521520';
    ctx.fillRect(daisX + 54, location.groundY - 128, 68, 106);
    ctx.fillStyle = '#d4a348';
    ctx.fillRect(daisX + 48, location.groundY - 134, 80, 8);
    ctx.fillStyle = '#3d2229';
    ctx.fillRect(daisX + 70, location.groundY - 66, 36, 44);
    ctx.fillStyle = '#e5b85e';
    ctx.fillRect(daisX + 74, location.groundY - 72, 28, 6);
  }

  private drawFloor(location: LocationDef, camX: number, floorY = location.groundY): void {
    const { ctx } = this;
    const y = floorY;
    const h = VIEW_HEIGHT - y;

    if (location.id === 'alun_alun') {
      ctx.fillStyle = '#4a3531';
      ctx.fillRect(0, y, VIEW_WIDTH, h);
      ctx.fillStyle = '#6c4d41';
      ctx.fillRect(0, y, VIEW_WIDTH, 4);
      // Cobblestones
      ctx.fillStyle = '#3b2826';
      for (let x = -(camX % 24); x < VIEW_WIDTH; x += 24) {
        ctx.fillRect(x, y + 6, 18, 6);
        ctx.fillRect(x + 10, y + 16, 18, 6);
      }
      return;
    }

    if (location.id === 'taman_istana') {
      ctx.fillStyle = '#252e31';
      ctx.fillRect(0, y, VIEW_WIDTH, h);
      ctx.fillStyle = '#3b4a48';
      ctx.fillRect(0, y, VIEW_WIDTH, 4);
      // Stone garden tiles
      ctx.fillStyle = '#1e2528';
      for (let x = -(camX % 28); x < VIEW_WIDTH; x += 28) {
        ctx.fillRect(x + 2, y + 7, 22, 8);
        ctx.fillRect(x + 14, y + 19, 22, 8);
      }
      return;
    }

    if (location.id === 'koridor_istana') {
      ctx.fillStyle = '#1d1624';
      ctx.fillRect(0, y, VIEW_WIDTH, h);
      // Maroon-gold runner carpet
      ctx.fillStyle = '#5c1d28';
      ctx.fillRect(0, y, VIEW_WIDTH, 10);
      ctx.fillStyle = '#b5843c';
      ctx.fillRect(0, y, VIEW_WIDTH, 2);
      ctx.fillRect(0, y + 8, VIEW_WIDTH, 2);
      return;
    }

    // Balairung polished marble & royal carpet
    ctx.fillStyle = '#231621';
    ctx.fillRect(0, y, VIEW_WIDTH, h);
    ctx.fillStyle = '#6e1927';
    ctx.fillRect(0, y, VIEW_WIDTH, 12);
    ctx.fillStyle = '#e0af52';
    ctx.fillRect(0, y, VIEW_WIDTH, 2);
    ctx.fillRect(0, y + 10, VIEW_WIDTH, 2);
  }

  private drawActor(actor: CutsceneActor, camX: number, groundY: number, time: number): void {
    const dir = actor.facing === 'right' ? 1 : -1;
    const screenX = Math.floor(actor.x - camX + (actor.shiftX ?? 0) * dir);
    const feetY = Math.floor(groundY + (actor.yOffset ?? 0));
    const isMoving = actor.pose === 'walk1' || actor.pose === 'walk2';
    const scaleX = actor.scaleX ?? 1;
    const scaleY = actor.scaleY ?? 1;
    const real = this.ctx;

    // Passive Dark Knight crimson-black aura behind Brama in Phase 2
    if (actor.darkAura) {
      this.drawDarkKnightAura(screenX, feetY, dir, time);
    }
    // Tekad Membara azure-gold aura behind Asep (6s buff after Amarah Pengawal)
    if (actor.tekadAura) {
      this.drawTekadAura(screenX, feetY, dir, time);
    }

    real.save();
    if (actor.alpha !== undefined) {
      real.globalAlpha = actor.alpha;
    }

    // Shadow stays on the floor; only the body leans & squash-stretches.
    real.fillStyle = 'rgba(0, 0, 0, 0.38)';
    const shadowW = Math.round(16 * Math.max(0.7, scaleX));
    real.fillRect(screenX - Math.floor(shadowW / 2), groundY - 1, shadowW, 3);

    real.translate(screenX, feetY);
    real.rotate((actor.lean ?? 0) * dir);
    if (scaleX !== 1 || scaleY !== 1) {
      real.scale(scaleX, scaleY);
    }

    const flash = actor.flash ?? 0;
    if (flash > 0.02) {
      const size = 112;
      const off = this.tintCanvas;
      if (off.width !== size) {
        off.width = size;
        off.height = size;
      }
      const octx = off.getContext('2d');
      if (octx) {
        octx.clearRect(0, 0, size, size);
        octx.imageSmoothingEnabled = false;
        this.ctx = octx;
        this.drawActorBody(actor, size / 2, size - 8, isMoving, time);
        this.ctx = real;
        octx.globalCompositeOperation = 'source-atop';
        octx.globalAlpha = Math.min(1, flash);
        octx.fillStyle = actor.flashColor ?? '#ffffff';
        octx.fillRect(0, 0, size, size);
        octx.globalAlpha = 1;
        octx.globalCompositeOperation = 'source-over';
        real.drawImage(off, -size / 2, -(size - 8));
      }
    } else {
      this.drawActorBody(actor, 0, 0, isMoving, time);
    }
    real.restore();

    // Weapon glint telegraph (Blasphemous / Dead Cells style)
    if (actor.glint && actor.glint.intensity > 0.05) {
      const gx = screenX + actor.glint.offsetX * dir;
      const gy = feetY + actor.glint.offsetY;
      this.drawWeaponGlint(gx, gy, actor.glint.color, actor.glint.intensity, time);
    }

    if (actor.alert && !actor.glint) {
      const pulse = 0.65 + Math.sin(time * 40) * 0.35;
      real.save();
      real.globalAlpha = pulse;
      real.fillStyle = '#ff3b30';
      const ax = screenX;
      const ay = feetY - 66;
      real.fillRect(ax - 1, ay, 3, 9);
      real.fillRect(ax - 1, ay + 11, 3, 3);
      real.restore();
    }
  }

  private drawActorBody(
    actor: CutsceneActor,
    x: number,
    y: number,
    isMoving: boolean,
    time: number
  ): void {
    if (actor.anim && this.drawSpriteFrame(actor.anim, x, y, actor.facing)) {
      return;
    }
    this.drawCharacter(actor.visual, x, y, actor.facing, isMoving, 0, time, actor.pose, true);
  }

  private drawSpriteFrame(
    anim: SpriteAnimFrame,
    x: number,
    groundY: number,
    facing: Direction
  ): boolean {
    const sheet = this.spriteRegistry?.getBattleSheet?.(anim.sheet);
    if (!sheet || sheet.width < anim.frameWidth) {
      return false;
    }
    const maxFrames = Math.max(1, Math.floor(sheet.width / anim.frameWidth));
    const frameIndex = Math.max(0, Math.min(maxFrames - 1, Math.floor(anim.frame)));
    const sx = frameIndex * anim.frameWidth;
    const { ctx } = this;

    ctx.save();
    ctx.translate(x, groundY);
    if (facing === 'left') {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      sheet,
      sx,
      0,
      anim.frameWidth,
      anim.frameHeight,
      Math.floor(-anim.frameWidth / 2),
      -anim.frameHeight,
      anim.frameWidth,
      anim.frameHeight
    );
    ctx.restore();
    return true;
  }

  private drawDarkKnightAura(screenX: number, feetY: number, dir: number, time: number): void {
    const { ctx } = this;
    ctx.save();
    // Dark crimson under-glow on the marble floor
    ctx.globalAlpha = 0.24 + Math.sin(time * 7) * 0.06;
    ctx.fillStyle = '#6b0c1c';
    ctx.fillRect(screenX - 18, feetY - 4, 36, 5);

    // Rising dark smoke & crimson embers
    for (let i = 0; i < 8; i++) {
      const phase = (time * 1.6 + i * 0.37) % 1;
      const px = screenX + Math.sin(time * 3.5 + i * 2.1) * 11 - dir * 3;
      const py = feetY - 6 - phase * 48;
      const sz = i % 3 === 0 ? 4 : 3;
      ctx.globalAlpha = (1 - phase) * (i % 2 === 0 ? 0.55 : 0.42);
      ctx.fillStyle = i % 3 === 0 ? '#d92638' : '#26070d';
      ctx.fillRect(Math.floor(px - sz / 2), Math.floor(py - sz / 2), sz, sz);
    }
    ctx.restore();
  }

  private drawTekadAura(screenX: number, feetY: number, dir: number, time: number): void {
    const { ctx } = this;
    ctx.save();
    // Azure-gold under-glow on the marble floor
    ctx.globalAlpha = 0.28 + Math.sin(time * 9) * 0.08;
    ctx.fillStyle = '#4e8df5';
    ctx.fillRect(screenX - 15, feetY - 3, 30, 4);
    ctx.fillStyle = '#ffd875';
    ctx.fillRect(screenX - 9, feetY - 2, 18, 2);

    // Rising azure-gold determination embers
    for (let i = 0; i < 8; i++) {
      const phase = (time * 2.1 + i * 0.31) % 1;
      const px = screenX + Math.sin(time * 4.5 + i * 1.9) * 10 - dir * 2;
      const py = feetY - 5 - phase * 46;
      const sz = i % 3 === 0 ? 3 : 2;
      ctx.globalAlpha = (1 - phase) * (i % 2 === 0 ? 0.8 : 0.65);
      ctx.fillStyle = i % 2 === 0 ? '#ffd875' : '#6cb4ff';
      ctx.fillRect(Math.floor(px - sz / 2), Math.floor(py - sz / 2), sz, sz);
    }
    ctx.restore();
  }

  private drawWeaponGlint(
    x: number,
    y: number,
    color: string,
    intensity: number,
    time: number
  ): void {
    const { ctx } = this;
    const pulse = 0.75 + 0.25 * Math.sin(time * 42);
    const arm = Math.round((8 + intensity * 12) * pulse);
    const diag = Math.round(arm * 0.45);

    ctx.save();
    ctx.translate(Math.floor(x), Math.floor(y));
    ctx.globalAlpha = Math.min(1, intensity * 0.95);

    // Contracting parry timing ring around weapon glint
    const ringRadius = Math.max(4, Math.round(22 * (1 - intensity * 0.7)));
    ctx.strokeStyle = color;
    ctx.lineWidth = intensity > 0.7 ? 1.5 : 1;
    ctx.globalAlpha = Math.min(0.85, intensity * 0.68);
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = Math.min(1, intensity * 0.95);
    // Outer colored flare
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.lineTo(arm, 0);
    ctx.moveTo(0, -arm);
    ctx.lineTo(0, arm);
    ctx.stroke();

    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-diag, -diag);
    ctx.lineTo(diag, diag);
    ctx.moveTo(-diag, diag);
    ctx.lineTo(diag, -diag);
    ctx.stroke();

    // Hot white core
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }

  private getSpriteBottomPad(img: HTMLImageElement): number {
    const cached = this.spriteBottomPad.get(img);
    if (cached !== undefined) {
      return cached;
    }

    const w = img.width;
    const h = img.height;
    if (w <= 0 || h <= 0) {
      this.spriteBottomPad.set(img, 0);
      return 0;
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const octx = canvas.getContext('2d');
    if (!octx) {
      this.spriteBottomPad.set(img, 0);
      return 0;
    }

    octx.drawImage(img, 0, 0);
    const data = octx.getImageData(0, 0, w, h).data;
    let pad = 0;
    for (let y = h - 1; y >= 0; y--) {
      let hasOpaque = false;
      const rowOffset = y * w * 4;
      for (let x = 0; x < w; x++) {
        if (data[rowOffset + x * 4 + 3] > 10) {
          hasOpaque = true;
          break;
        }
      }
      if (hasOpaque) {
        break;
      }
      pad++;
    }

    this.spriteBottomPad.set(img, pad);
    return pad;
  }

  private getUnifiedCharacterSheet(
    visual: CharacterVisualId,
    isMoving: boolean,
    walkCycle: number,
    time: number,
    forcedPose?: SpritePose,
    phaseOffset = 0
  ): SpriteAnimFrame {
    if (visual === 'asep') {
      if (isMoving) {
        return {
          sheet: 'asep_explore_walk',
          frame: Math.floor((walkCycle / Math.PI) * 4) % 8,
          frameWidth: 64,
          frameHeight: 64
        };
      }
      return {
        sheet: 'asep_explore_idle',
        frame: Math.floor(time * 7.5 + phaseOffset) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    }
    if (visual === 'surni') {
      return {
        sheet: 'surni_idle_battle',
        frame: Math.floor(time * 7.2 + phaseOffset) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    }
    if (visual === 'brama') {
      return {
        sheet: forcedPose === 'unmasked' ? 'brama_p2_idle' : 'brama_p1_idle',
        frame: Math.floor(time * 7.5 + phaseOffset) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
    }
    if (visual === 'warga') {
      return {
        sheet: 'warga_idle',
        frame: Math.floor(time * 6.8 + phaseOffset) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    }
    if (visual === 'penjaga') {
      if (isMoving) {
        return {
          sheet: 'penjaga_walk',
          frame:
            walkCycle > 0
              ? Math.floor((walkCycle / Math.PI) * 4) % 8
              : Math.floor(time * 8.5 + phaseOffset) % 8,
          frameWidth: 64,
          frameHeight: 64
        };
      }
      return {
        sheet: 'penjaga_idle',
        frame: Math.floor(time * 6.5 + phaseOffset) % 8,
        frameWidth: 64,
        frameHeight: 64
      };
    }
    if (visual === 'pengawal_elit') {
      if (isMoving) {
        return {
          sheet: 'pengawal_elit_walk',
          frame:
            walkCycle > 0
              ? Math.floor((walkCycle / Math.PI) * 4) % 8
              : Math.floor(time * 9.0 + phaseOffset) % 8,
          frameWidth: 80,
          frameHeight: 64
        };
      }
      return {
        sheet: 'pengawal_elit_idle',
        frame: Math.floor(time * 7.2 + phaseOffset) % 8,
        frameWidth: 80,
        frameHeight: 64
      };
    }
    return {
      sheet: 'pelayan_idle',
      frame: Math.floor(time * 7.0 + phaseOffset) % 8,
      frameWidth: 64,
      frameHeight: 64
    };
  }

  private drawCharacter(
    visual: CharacterVisualId,
    x: number,
    groundY: number,
    facing: Direction,
    isMoving: boolean,
    walkCycle: number,
    time: number,
    forcedPose?: SpritePose,
    skipShadow = false,
    phaseOffset = 0
  ): void {
    const { ctx } = this;

    // Subtle ground shadow with gentle breathing/stride pulse
    if (!skipShadow) {
      const shadowPulse = isMoving
        ? Math.sin(walkCycle * 2) * 1.5
        : Math.sin(time * 3.2 + phaseOffset) * 0.8;
      const shadowW = Math.round(16 + shadowPulse);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fillRect(x - Math.floor(shadowW / 2), groundY - 1, shadowW, 3);
    }

    const unifiedAnim = this.getUnifiedCharacterSheet(
      visual,
      isMoving,
      walkCycle,
      time,
      forcedPose,
      phaseOffset
    );
    if (this.drawSpriteFrame(unifiedAnim, x, groundY, facing)) {
      return;
    }

    const pose: SpritePose =
      forcedPose ??
      (visual === 'asep' && isMoving
        ? Math.sin(walkCycle) >= 0
          ? 'walk1'
          : 'walk2'
        : 'idle');
    const customSprite = this.spriteRegistry?.getCharacterSprite?.(visual, pose);

    const bob = isMoving
      ? Math.abs(Math.round(Math.sin(walkCycle * 2)))
      : Math.round(Math.sin(time * 2.2) * 0.4);

    if (customSprite) {
      const w = customSprite.width;
      const h = customSprite.height;
      const bottomPad = this.getSpriteBottomPad(customSprite);
      ctx.save();
      ctx.translate(x, groundY + bottomPad + 1 - bob);
      if (facing === 'left') {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(customSprite, Math.floor(-w / 2), -h);
      ctx.restore();
      return;
    }

    const dir = facing === 'right' ? 1 : -1;
    const stepWave = isMoving ? Math.sin(walkCycle) : 0;

    if (visual === 'asep') {
      this.drawAsepSprite(x, groundY - bob, dir, stepWave, isMoving);
      return;
    }
    if (visual === 'surni') {
      this.drawSurniSprite(x, groundY - bob, dir);
      return;
    }
    if (visual === 'brama') {
      this.drawBramaSprite(x, groundY - bob, dir);
      return;
    }
    this.drawNpcSprite(visual, x, groundY - bob, dir);
  }

  private drawAsepSprite(
    x: number,
    y: number,
    dir: number,
    stepWave: number,
    isMoving: boolean
  ): void {
    const { ctx } = this;
    const legOffset = isMoving ? Math.round(stepWave * 3) : 0;

    // Legs & boots (tall slim ~44px total)
    ctx.fillStyle = '#1b1d2b';
    ctx.fillRect(x - 4 + legOffset, y - 12, 3, 12);
    ctx.fillRect(x + 1 - legOffset, y - 12, 3, 12);
    ctx.fillStyle = '#3d281e';
    ctx.fillRect(x - 4 + legOffset, y - 4, 4, 4);
    ctx.fillRect(x + 1 - legOffset, y - 4, 4, 4);

    // Short batik waist cloth
    ctx.fillStyle = '#5e3c27';
    ctx.fillRect(x - 6, y - 18, 12, 7);
    ctx.fillStyle = '#b88b58';
    ctx.fillRect(x - 5, y - 16, 3, 2);
    ctx.fillRect(x + 1, y - 14, 3, 2);

    // Indigo soldier tunic (slim torso)
    ctx.fillStyle = '#283b6e';
    ctx.fillRect(x - 5, y - 30, 10, 13);
    ctx.fillStyle = '#3a5396';
    ctx.fillRect(x - 3, y - 29, 6, 9);

    // Brown leather shoulder guard
    ctx.fillStyle = '#6e452b';
    ctx.fillRect(x - 6, y - 31, 5, 5);
    ctx.fillRect(x + 2, y - 31, 4, 4);

    // Short sword / golok at hip
    ctx.fillStyle = '#8b93a8';
    ctx.fillRect(x - dir * 8, y - 18, 6, 2);
    ctx.fillStyle = '#634329';
    ctx.fillRect(x - dir * 4, y - 19, 3, 3);

    // Arms
    const armSwing = isMoving ? Math.round(stepWave * 2) : 0;
    ctx.fillStyle = '#283b6e';
    ctx.fillRect(x - 7, y - 28 + armSwing, 2, 9);
    ctx.fillRect(x + 5, y - 28 - armSwing, 2, 9);
    ctx.fillStyle = '#d4a67d';
    ctx.fillRect(x - 7, y - 20 + armSwing, 2, 3);
    ctx.fillRect(x + 5, y - 20 - armSwing, 2, 3);

    // Head & face
    ctx.fillStyle = '#d8aa82';
    ctx.fillRect(x - 4, y - 40, 8, 9);

    // Messy black hair
    ctx.fillStyle = '#15141c';
    ctx.fillRect(x - 5, y - 44, 10, 5);
    ctx.fillRect(x - 6, y - 42, 2, 5);
    ctx.fillRect(x + 4, y - 42, 2, 4);
    ctx.fillRect(x - 3, y - 45, 3, 2);
    ctx.fillRect(x + 1, y - 45, 4, 2);

    // Visual Anchor: Black square-frame glasses (clearly visible in facing direction)
    const eyeCenter = x + dir * 2;
    ctx.fillStyle = '#0c0b10';
    ctx.fillRect(eyeCenter - 3, y - 37, 4, 3);
    ctx.fillRect(eyeCenter + 1, y - 37, 3, 3);
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(eyeCenter - 2, y - 36, 2, 1);
    ctx.fillRect(eyeCenter + 2, y - 36, 1, 1);
  }

  private drawSurniSprite(x: number, y: number, dir: number): void {
    const { ctx } = this;
    // Petite ~39px tall (160cm vs Asep's 180cm)
    // Batik skirt
    ctx.fillStyle = '#5c4138';
    ctx.fillRect(x - 5, y - 16, 10, 15);
    ctx.fillStyle = '#cfa76e';
    ctx.fillRect(x - 4, y - 12, 2, 2);
    ctx.fillRect(x + 1, y - 8, 2, 2);

    // Ivory / cream kebaya + soft pastel shawl
    ctx.fillStyle = '#f2ead7';
    ctx.fillRect(x - 5, y - 27, 10, 12);
    ctx.fillStyle = '#d9bfd6';
    ctx.fillRect(x - 6, y - 26, 3, 10);
    ctx.fillRect(x + 3, y - 26, 3, 10);

    // Face
    ctx.fillStyle = '#efd0b6';
    ctx.fillRect(x - 4, y - 35, 8, 8);
    // Soft eyes
    ctx.fillStyle = '#241b24';
    ctx.fillRect(x + dir * 2 - 2, y - 32, 1, 2);
    ctx.fillRect(x + dir * 2 + 1, y - 32, 1, 2);

    // Black hair + back ponytail + golden hairpin + 2 side locks
    ctx.fillStyle = '#18141e';
    ctx.fillRect(x - 5, y - 39, 10, 5);
    // Back ponytail
    ctx.fillRect(x - dir * 6, y - 36, 3, 9);
    // Two long side locks framing cheeks
    ctx.fillRect(x - 5, y - 35, 2, 8);
    ctx.fillRect(x + 3, y - 35, 2, 8);
    // Golden tusuk konde
    ctx.fillStyle = '#ebbf59';
    ctx.fillRect(x - dir * 5, y - 38, 3, 2);
  }

  private drawBramaSprite(x: number, y: number, dir: number): void {
    const { ctx } = this;
    // Broad-shouldered & imposing ~46px tall
    // Dark cape
    ctx.fillStyle = '#221118';
    ctx.fillRect(x - dir * 8, y - 33, 6, 26);

    // Armored legs
    ctx.fillStyle = '#1a171f';
    ctx.fillRect(x - 5, y - 13, 4, 13);
    ctx.fillRect(x + 1, y - 13, 4, 13);

    // Dark maroon + black + gold commander armor (wider torso & pauldrons)
    ctx.fillStyle = '#631724';
    ctx.fillRect(x - 7, y - 33, 14, 20);
    ctx.fillStyle = '#1a151c';
    ctx.fillRect(x - 4, y - 30, 8, 12);
    // Gold trim & pauldrons
    ctx.fillStyle = '#e0af4c';
    ctx.fillRect(x - 9, y - 34, 5, 5);
    ctx.fillRect(x + 4, y - 34, 5, 5);
    ctx.fillRect(x - 6, y - 20, 12, 2);

    // Ornate sword hilt
    ctx.fillStyle = '#e0af4c';
    ctx.fillRect(x + dir * 6, y - 20, 4, 3);
    ctx.fillStyle = '#9aa3b8';
    ctx.fillRect(x + dir * 7, y - 17, 2, 12);

    // Gold-engraved full helmet
    ctx.fillStyle = '#2a222b';
    ctx.fillRect(x - 5, y - 45, 10, 12);
    ctx.fillStyle = '#e0af4c';
    ctx.fillRect(x - 6, y - 46, 12, 3);
    ctx.fillRect(x - 2, y - 48, 4, 2);
    // Helmet visor slit
    ctx.fillStyle = '#0e0b12';
    ctx.fillRect(x + dir * 1 - 2, y - 40, 6, 2);
  }

  private drawNpcSprite(visual: CharacterVisualId, x: number, y: number, dir: number): void {
    const { ctx } = this;
    ctx.fillStyle = '#2a262c';
    ctx.fillRect(x - 4, y - 12, 3, 12);
    ctx.fillRect(x + 1, y - 12, 3, 12);

    if (visual === 'penjaga') {
      // Muted grey/brown guard uniform + spear
      ctx.fillStyle = '#4c4b52';
      ctx.fillRect(x - 5, y - 30, 10, 18);
      ctx.fillStyle = '#bfa084';
      ctx.fillRect(x - 4, y - 39, 8, 9);
      ctx.fillStyle = '#62636b';
      ctx.fillRect(x - 5, y - 42, 10, 5);
      // Spear
      ctx.fillStyle = '#523828';
      ctx.fillRect(x + dir * 7, y - 44, 2, 44);
      ctx.fillStyle = '#a3aab8';
      ctx.fillRect(x + dir * 7, y - 48, 2, 5);
      return;
    }

    if (visual === 'pelayan') {
      ctx.fillStyle = '#594b45';
      ctx.fillRect(x - 5, y - 15, 10, 15);
      ctx.fillStyle = '#9e9283';
      ctx.fillRect(x - 5, y - 27, 10, 12);
      ctx.fillStyle = '#c9a98d';
      ctx.fillRect(x - 4, y - 35, 8, 8);
      ctx.fillStyle = '#241e24';
      ctx.fillRect(x - 5, y - 39, 10, 5);
      ctx.fillRect(x - dir * 6, y - 37, 3, 4);
      return;
    }

    // Warga: muted earth shirt + iket kepala
    ctx.fillStyle = '#6e5e4f';
    ctx.fillRect(x - 5, y - 29, 10, 17);
    ctx.fillStyle = '#c49d7e';
    ctx.fillRect(x - 4, y - 38, 8, 9);
    ctx.fillStyle = '#4f3b2e';
    ctx.fillRect(x - 5, y - 41, 10, 4);
  }

  private drawNpcLabel(npc: NpcEntity, x: number, groundY: number, isNearest: boolean): void {
    const { ctx } = this;
    const y =
      npc.visual === 'brama'
        ? groundY - 58
        : npc.visual === 'pengawal_elit'
          ? groundY - 56
          : npc.visual === 'surni'
            ? groundY - 47
            : groundY - 52;

    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.textAlign = 'center';
    const text = npc.name;
    const width = ctx.measureText(text).width + 8;

    ctx.fillStyle = isNearest ? 'rgba(20, 16, 30, 0.92)' : 'rgba(13, 11, 20, 0.65)';
    ctx.fillRect(Math.floor(x - width / 2), y - 10, Math.ceil(width), 11);

    if (isNearest) {
      ctx.strokeStyle = '#e5b869';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.floor(x - width / 2) + 0.5, y - 9.5, Math.ceil(width) - 1, 10);
    }

    ctx.fillStyle = isNearest ? '#ffe8b5' : '#cfc5b2';
    ctx.fillText(text, x, y - 2);
  }

  private drawParticles(
    particles: readonly AmbientParticle[],
    camX: number,
    camY: number,
    time: number
  ): void {
    const { ctx } = this;
    for (const p of particles) {
      const sx = Math.floor(p.x - camX);
      const sy = Math.floor(p.y - camY);
      if (sx < -4 || sx > VIEW_WIDTH + 4 || sy < -4 || sy > VIEW_HEIGHT + 4) {
        continue;
      }
      const pulse = 0.65 + 0.35 * Math.sin(time * 3 + p.phase);
      ctx.globalAlpha = p.alpha * pulse;
      ctx.fillStyle = p.color;
      ctx.fillRect(sx, sy, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawLocationLighting(location: LocationDef, camX: number, time: number): void {
    const { ctx } = this;
    ctx.save();
    if (location.id === 'alun_alun') {
      // Warm golden sunbeams slanting through the evening haze
      for (let i = 0; i < 3; i++) {
        const bx = ((i * 190 + 60 - camX * 0.18) % (VIEW_WIDTH + 160)) - 40;
        const sway = Math.sin(time * 0.5 + i * 1.7) * 6;
        const a = 0.05 + Math.sin(time * 0.9 + i) * 0.015;
        ctx.fillStyle = `rgba(255, 214, 140, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(bx + sway, 0);
        ctx.lineTo(bx + 34 + sway, 0);
        ctx.lineTo(bx - 40 + sway, location.groundY);
        ctx.lineTo(bx - 82 + sway, location.groundY);
        ctx.closePath();
        ctx.fill();
      }
    } else if (location.id === 'taman_istana') {
      const dusk = ctx.createLinearGradient(0, 0, 0, location.groundY);
      dusk.addColorStop(0, 'rgba(120, 60, 110, 0.10)');
      dusk.addColorStop(0.6, 'rgba(255, 150, 110, 0.07)');
      dusk.addColorStop(1, 'rgba(255, 190, 120, 0.12)');
      ctx.fillStyle = dusk;
      ctx.fillRect(0, 0, VIEW_WIDTH, location.groundY);
    } else if (location.id === 'koridor_istana') {
      // Flickering torch glows along the corridor (world-space)
      for (const wx of [120, 310, 500, 690]) {
        const sx = wx - camX;
        if (sx < -80 || sx > VIEW_WIDTH + 80) {
          continue;
        }
        const flicker = 0.16 + Math.sin(time * 9 + wx) * 0.04 + Math.sin(time * 23 + wx * 0.3) * 0.025;
        const glow = ctx.createRadialGradient(sx, 96, 4, sx, 96, 82);
        glow.addColorStop(0, `rgba(255, 176, 84, ${flicker.toFixed(3)})`);
        glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(sx - 90, 6, 180, 180);
      }
      ctx.fillStyle = 'rgba(14, 12, 40, 0.16)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    } else if (location.id === 'balairung') {
      // Cold silver moonlight shafts falling from the upper left
      for (let i = 0; i < 3; i++) {
        const bx = 70 + i * 150 - (camX * 0.12) % 150;
        const a = 0.055 + Math.sin(time * 0.7 + i * 2) * 0.012;
        ctx.fillStyle = `rgba(170, 200, 255, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 26, 0);
        ctx.lineTo(bx + 120, location.groundY);
        ctx.lineTo(bx + 82, location.groundY);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawForegroundAtmosphere(location: LocationDef, camX: number, time: number): void {
    const { ctx } = this;
    this.drawLocationLighting(location, camX, time);
    if (location.id === 'koridor_istana' || location.id === 'balairung') {
      // Soft dark vignette at edges to heighten night tension
      const vignette = ctx.createLinearGradient(0, 0, VIEW_WIDTH, 0);
      vignette.addColorStop(0, 'rgba(6, 5, 11, 0.42)');
      vignette.addColorStop(0.14, 'rgba(6, 5, 11, 0)');
      vignette.addColorStop(0.86, 'rgba(6, 5, 11, 0)');
      vignette.addColorStop(1, 'rgba(6, 5, 11, 0.42)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    } else if (location.id === 'alun_alun') {
      const warmHaze = 0.06 + Math.sin(time * 0.8) * 0.015;
      ctx.fillStyle = `rgba(232, 168, 92, ${warmHaze.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, location.groundY);
    }

    // Subtle stone border along bottom edge
    const edgeMark = Math.floor(camX * 0.1) % 32;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, VIEW_HEIGHT - 6, VIEW_WIDTH, 6);
    ctx.fillStyle = 'rgba(229, 184, 105, 0.06)';
    for (let x = -edgeMark; x < VIEW_WIDTH; x += 32) {
      ctx.fillRect(x, VIEW_HEIGHT - 5, 14, 1);
    }
  }

  private drawPrompts(data: RenderContextData, camX: number, camY: number): void {
    const { ctx } = this;
    const { location, nearestNpc, nearestPortal, time } = data;
    const bob = Math.round(Math.sin(time * 4.5) * 2);

    // Portal exit markers
    for (const portal of location.portals) {
      const portalMidX = Math.floor((portal.xStart + portal.xEnd) / 2 - camX);
      const markerX = portal.direction === 'right' ? Math.min(VIEW_WIDTH - 44, portalMidX) : Math.max(44, portalMidX);
      const markerY = location.groundY - camY - 46 + bob;

      const isClose = nearestPortal?.id === portal.id;
      const label = portal.direction === 'right' ? `${portal.label} →` : `← ${portal.label}`;

      ctx.font = 'bold 8px "Courier New", monospace';
      ctx.textAlign = 'center';
      const w = Math.ceil(ctx.measureText(label).width) + 10;

      ctx.fillStyle = isClose ? 'rgba(57, 77, 133, 0.92)' : 'rgba(13, 11, 20, 0.78)';
      ctx.fillRect(Math.floor(markerX - w / 2), markerY - 10, w, 13);
      ctx.strokeStyle = isClose ? '#ffe59c' : 'rgba(229, 184, 105, 0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.floor(markerX - w / 2) + 0.5, markerY - 9.5, w - 1, 12);

      ctx.fillStyle = '#fff3d6';
      ctx.fillText(label, markerX, markerY - 1);
    }

    // Nearest NPC [E] / ✦ prompt
    if (nearestNpc) {
      const nx = Math.floor(nearestNpc.x - camX);
      const ny =
        nearestNpc.visual === 'brama'
          ? location.groundY - camY - 72 + bob
          : nearestNpc.visual === 'pengawal_elit'
            ? location.groundY - camY - 70 + bob
            : nearestNpc.visual === 'surni'
              ? location.groundY - camY - 61 + bob
              : location.groundY - camY - 66 + bob;

      ctx.fillStyle = 'rgba(13, 11, 20, 0.92)';
      ctx.fillRect(nx - 14, ny - 11, 28, 12);
      ctx.strokeStyle = '#e5b869';
      ctx.lineWidth = 1;
      ctx.strokeRect(nx - 13.5, ny - 10.5, 27, 11);

      ctx.font = 'bold 8px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd982';
      ctx.fillText('[E] ✦', nx, ny - 2);
    } else if (data.nearestProp) {
      const prop = data.nearestProp;
      const px = Math.floor(prop.x - camX);
      const py = location.groundY - camY - 46 + bob;
      const label = `[E] ${prop.promptLabel ?? prop.name}`;

      ctx.font = 'bold 8px "Courier New", monospace';
      ctx.textAlign = 'center';
      const w = Math.ceil(ctx.measureText(label).width) + 10;

      ctx.fillStyle = 'rgba(13, 11, 20, 0.92)';
      ctx.fillRect(Math.floor(px - w / 2), py - 11, w, 12);
      ctx.strokeStyle = '#e5b869';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.floor(px - w / 2) + 0.5, py - 10.5, w - 1, 11);

      ctx.fillStyle = '#ffd982';
      ctx.fillText(label, px, py - 2);
    }
  }

  private drawInteractiveProp(
    prop: InteractiveProp,
    x: number,
    groundY: number,
    time: number,
    inspected: boolean,
    isNearest: boolean
  ): void {
    const { ctx } = this;
    ctx.save();

    if (prop.kind === 'poster') {
      // Wooden notice board with hanging decree & red wax seal
      ctx.fillStyle = '#3b2419';
      ctx.fillRect(x - 12, groundY - 38, 3, 38);
      ctx.fillRect(x + 9, groundY - 38, 3, 38);
      ctx.fillStyle = '#5c3826';
      ctx.fillRect(x - 14, groundY - 42, 28, 22);
      ctx.fillStyle = '#7c4c33';
      ctx.fillRect(x - 12, groundY - 40, 24, 18);
      // Parchment sheet
      ctx.fillStyle = '#e9dcc0';
      ctx.fillRect(x - 8, groundY - 38, 16, 14);
      ctx.fillStyle = '#8b6e52';
      ctx.fillRect(x - 6, groundY - 35, 11, 1);
      ctx.fillRect(x - 6, groundY - 32, 9, 1);
      ctx.fillRect(x - 6, groundY - 29, 10, 1);
      // Crimson wax seal
      ctx.fillStyle = '#b82534';
      ctx.fillRect(x + 2, groundY - 28, 4, 4);
    } else if (prop.kind === 'lotus_pond') {
      // Glowing stone water lantern & pink lotus blossom beside pond edge
      ctx.fillStyle = 'rgba(130, 195, 220, 0.25)';
      ctx.fillRect(x - 18, groundY - 3, 36, 4);
      ctx.fillStyle = '#3e4a4f';
      ctx.fillRect(x - 6, groundY - 12, 12, 12);
      ctx.fillStyle = '#58676e';
      ctx.fillRect(x - 8, groundY - 22, 16, 4);
      const glow = 0.7 + 0.3 * Math.sin(time * 4.5);
      ctx.fillStyle = `rgba(255, 214, 120, ${glow.toFixed(2)})`;
      ctx.fillRect(x - 4, groundY - 18, 8, 6);
      // Pink lotus petals nearby
      ctx.fillStyle = '#4c7c59';
      ctx.fillRect(x + 11, groundY - 3, 8, 2);
      ctx.fillStyle = '#f2a2bc';
      ctx.fillRect(x + 13, groundY - 6, 4, 3);
    } else {
      // Sealed letter resting on carved stone pedestal
      ctx.fillStyle = '#2d2438';
      ctx.fillRect(x - 10, groundY - 22, 20, 22);
      ctx.fillStyle = '#473957';
      ctx.fillRect(x - 12, groundY - 24, 24, 4);
      // Scroll & crimson seal
      ctx.fillStyle = '#efe2c6';
      ctx.fillRect(x - 8, groundY - 28, 16, 4);
      ctx.fillStyle = '#c41e33';
      ctx.fillRect(x - 1, groundY - 28, 3, 3);
    }

    // Subtle glint beacon when uninspected or nearest
    if (!inspected || isNearest) {
      const glintY = groundY - (prop.kind === 'poster' ? 48 : prop.kind === 'sealed_letter' ? 35 : 30);
      const pulse = 0.55 + 0.45 * Math.sin(time * 5.2);
      ctx.globalAlpha = isNearest ? 0.95 : pulse * 0.78;
      ctx.fillStyle = isNearest ? '#fff2b8' : '#e5b869';
      ctx.fillRect(x - 1, glintY - 3, 2, 6);
      ctx.fillRect(x - 3, glintY - 1, 6, 2);
    }

    ctx.restore();
  }

  private drawBattleFloorVfx(
    vfx: BattleVfxState,
    camX: number,
    camY: number,
    groundY: number,
    time: number
  ): void {
    const { ctx } = this;

    // Ground marble cracks from heavy slams / Combo 3 / Jurus Penentu
    for (const crack of vfx.groundCracks) {
      const alpha = Math.max(0, Math.min(1, crack.life / crack.maxLife));
      const cx = Math.floor(crack.x - camX);
      const cy = Math.floor(crack.y - camY);
      const half = Math.floor(crack.width / 2);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = '#09060c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - half, cy + 1);
      ctx.lineTo(cx - Math.floor(half * 0.45), cy - 2);
      ctx.lineTo(cx, cy + 2);
      ctx.lineTo(cx + Math.floor(half * 0.5), cy - 1);
      ctx.lineTo(cx + half, cy + 1);
      ctx.stroke();

      ctx.strokeStyle = crack.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - Math.floor(half * 0.7), cy);
      ctx.lineTo(cx, cy + 1);
      ctx.lineTo(cx + Math.floor(half * 0.7), cy);
      ctx.stroke();
      ctx.restore();
    }

    // Afterimage trails behind characters
    for (const ghost of vfx.afterimages) {
      this.drawAfterimage(ghost, camX, groundY, time);
    }

    // Physical dropped props (helmet shards, swords, golok) resting or bouncing on floor
    for (const prop of vfx.props) {
      this.drawDroppedProp(prop, camX, camY);
    }
  }

  private drawDroppedProp(prop: DroppedProp, camX: number, camY: number): void {
    const { ctx } = this;
    const sx = Math.floor(prop.x - camX);
    const sy = Math.floor(prop.y - camY);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(prop.rotation);

    if (prop.kind === 'helmet_shard') {
      ctx.fillStyle = '#2a222b';
      ctx.fillRect(-3, -2, 5, 4);
      ctx.fillStyle = '#e0af4c';
      ctx.fillRect(-3, -2, 5, 1);
    } else if (prop.kind === 'brama_sword') {
      // Ornate longsword
      ctx.fillStyle = '#b8c2d8';
      ctx.fillRect(-6, -1, 16, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, -1, 5, 1);
      ctx.fillStyle = '#e0af4c';
      ctx.fillRect(-8, -2, 4, 4);
      ctx.fillStyle = '#221824';
      ctx.fillRect(-12, -1, 4, 2);
    } else if (prop.kind === 'decree_letter') {
      // False indictment scroll with red wax seal (Ending C arrest foreground)
      ctx.fillStyle = '#7c5c33';
      ctx.fillRect(-11, -6, 22, 12);
      ctx.fillStyle = '#e9dcc0';
      ctx.fillRect(-10, -5, 20, 10);
      ctx.fillStyle = '#f7f0dd';
      ctx.fillRect(-9, -4, 13, 3);
      ctx.fillStyle = '#c3ac82';
      ctx.fillRect(-9, -1, 17, 1);
      ctx.fillRect(-9, 2, 11, 1);
      ctx.fillStyle = '#d8c49c';
      ctx.fillRect(5, -5, 5, 4);
      ctx.fillStyle = '#e0af4c';
      ctx.fillRect(-4, -5, 1, 10);
      ctx.fillStyle = '#a8202f';
      ctx.fillRect(1, -1, 4, 5);
      ctx.fillStyle = '#d24650';
      ctx.fillRect(1, -1, 2, 2);
    } else {
      // Asep's unified ~15px straight guard sword
      ctx.fillStyle = '#100e18';
      ctx.fillRect(-10, -2, 22, 4);
      ctx.fillRect(-5, -4, 4, 8);
      ctx.fillStyle = '#d4e0f2';
      ctx.fillRect(-3, -1, 13, 3);
      ctx.fillRect(10, 0, 2, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -1, 12, 1);
      ctx.fillStyle = '#c49848';
      ctx.fillRect(-4, -3, 2, 6);
      ctx.fillRect(-9, -1, 2, 2);
      ctx.fillStyle = '#593824';
      ctx.fillRect(-7, -1, 3, 2);
    }
    ctx.restore();
  }

  private drawAfterimage(
    ghost: AfterimageGhost,
    camX: number,
    groundY: number,
    time: number
  ): void {
    const alpha = Math.max(0, (ghost.life / ghost.maxLife) * ghost.alpha);
    if (alpha <= 0.02) {
      return;
    }
    const dir = ghost.facing === 'right' ? 1 : -1;
    const screenX = Math.floor(ghost.x - camX);
    const feetY = Math.floor(groundY + ghost.yOffset);
    const real = this.ctx;
    const size = 112;
    const off = this.tintCanvas;
    if (off.width !== size) {
      off.width = size;
      off.height = size;
    }
    const octx = off.getContext('2d');
    if (!octx) {
      return;
    }

    octx.clearRect(0, 0, size, size);
    octx.imageSmoothingEnabled = false;
    this.ctx = octx;
    if (!ghost.anim || !this.drawSpriteFrame(ghost.anim, size / 2, size - 8, ghost.facing)) {
      this.drawCharacter(ghost.visual, size / 2, size - 8, ghost.facing, false, 0, time, ghost.pose, true);
    }
    this.ctx = real;

    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = ghost.tint;
    octx.globalAlpha = 0.85;
    octx.fillRect(0, 0, size, size);
    octx.globalAlpha = 1;
    octx.globalCompositeOperation = 'source-over';

    real.save();
    real.globalAlpha = alpha;
    real.translate(screenX, feetY);
    real.rotate(ghost.lean * dir);
    if (ghost.scaleX !== 1 || ghost.scaleY !== 1) {
      real.scale(ghost.scaleX, ghost.scaleY);
    }
    real.drawImage(off, -size / 2, -(size - 8));
    real.restore();
  }

  private drawBattleWorldVfx(
    vfx: BattleVfxState,
    camX: number,
    camY: number,
    _time: number
  ): void {
    const { ctx } = this;

    // Ground dust & skid clouds
    for (const d of vfx.dusts) {
      const t = 1 - Math.max(0, d.life / d.maxLife);
      const alpha = Math.max(0, (1 - t) * 0.65);
      const r = Math.max(1, Math.round(d.radius + d.grow * t));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = d.color;
      ctx.fillRect(Math.floor(d.x - camX - r), Math.floor(d.y - camY - r), r * 2, r * 2);
      ctx.restore();
    }

    // Crescent arc & line slashes
    for (const slash of vfx.slashes) {
      this.drawSlashEffect(slash, camX, camY);
    }

    // Expanding shockwave impact rings
    for (const ring of vfx.rings) {
      const progress = 1 - Math.max(0, ring.life / ring.maxLife);
      const radius = ring.radius + (ring.maxRadius - ring.radius) * (1 - Math.pow(1 - progress, 3));
      const alpha = Math.max(0, 1 - progress);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = Math.max(1, ring.width * (1 - progress * 0.6));
      ctx.beginPath();
      ctx.arc(Math.floor(ring.x - camX), Math.floor(ring.y - camY), radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const sp of vfx.sparks) {
      const alpha = Math.max(0, sp.life / sp.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.floor(sp.x - camX), Math.floor(sp.y - camY), sp.size, sp.size);
      ctx.restore();
    }

    for (const tx of vfx.texts) {
      const alpha = Math.max(0, Math.min(1, (tx.life / tx.maxLife) * 1.6));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${tx.size}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0a0810';
      ctx.fillText(tx.text, Math.floor(tx.x - camX) + 1, Math.floor(tx.y - camY) + 1);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, Math.floor(tx.x - camX), Math.floor(tx.y - camY));
      ctx.restore();
    }

    // Dramatic spotlight dimming in Ending B kneel scene
    if (vfx.spotlightAlpha > 0.01) {
      const lx = Math.floor(vfx.spotlightX - camX);
      const a = Math.min(0.82, vfx.spotlightAlpha);
      const shade = ctx.createRadialGradient(lx, 186, 28, lx, 186, 175);
      shade.addColorStop(0, 'rgba(6, 5, 12, 0)');
      shade.addColorStop(0.45, `rgba(6, 5, 12, ${(a * 0.45).toFixed(3)})`);
      shade.addColorStop(1, `rgba(6, 5, 12, ${a.toFixed(3)})`);
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

      // Soft cool moonlight cone from above
      const beam = ctx.createLinearGradient(0, 0, 0, 224);
      beam.addColorStop(0, `rgba(155, 188, 255, ${(a * 0.08).toFixed(3)})`);
      beam.addColorStop(0.75, `rgba(170, 200, 255, ${(a * 0.18).toFixed(3)})`);
      beam.addColorStop(1, 'rgba(170, 200, 255, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx - 26, 0);
      ctx.lineTo(lx + 26, 0);
      ctx.lineTo(lx + 68, 224);
      ctx.lineTo(lx - 68, 224);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawSlashEffect(slash: SlashEffect, camX: number, camY: number): void {
    const { ctx } = this;
    const alpha = Math.max(0, slash.life / slash.maxLife);

    if (
      slash.kind === 'arc' &&
      slash.cx !== undefined &&
      slash.cy !== undefined &&
      slash.rx !== undefined &&
      slash.ry !== undefined &&
      slash.startAngle !== undefined &&
      slash.endAngle !== undefined
    ) {
      const steps = 10;
      const cx = slash.cx - camX;
      const cy = slash.cy - camY;
      const dir = slash.facing ?? 1;
      const thickness = slash.width * (0.55 + 0.45 * alpha);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Build tapered crescent polygon (thick in the middle, sharp at both tips)
      const outerPts: Array<[number, number]> = [];
      const innerPts: Array<[number, number]> = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const angle = slash.startAngle + (slash.endAngle - slash.startAngle) * u;
        const taper = Math.sin(u * Math.PI);
        const cos = Math.cos(angle) * dir;
        const sin = Math.sin(angle);
        const ox = cx + cos * (slash.rx + thickness * taper);
        const oy = cy + sin * (slash.ry + thickness * taper);
        const ix = cx + cos * Math.max(2, slash.rx - thickness * 0.75 * taper);
        const iy = cy + sin * Math.max(2, slash.ry - thickness * 0.75 * taper);
        outerPts.push([ox, oy]);
        innerPts.push([ix, iy]);
      }

      ctx.fillStyle = slash.color;
      ctx.beginPath();
      ctx.moveTo(outerPts[0][0], outerPts[0][1]);
      for (let i = 1; i < outerPts.length; i++) {
        ctx.lineTo(outerPts[i][0], outerPts[i][1]);
      }
      for (let i = innerPts.length - 1; i >= 0; i--) {
        ctx.lineTo(innerPts[i][0], innerPts[i][1]);
      }
      ctx.closePath();
      ctx.fill();

      // Bright inner core along the outer rim
      if (slash.coreColor) {
        ctx.strokeStyle = slash.coreColor;
        ctx.lineWidth = Math.max(1, slash.width * 0.35);
        ctx.beginPath();
        for (let i = 0; i < outerPts.length; i++) {
          const px = outerPts[i][0] * 0.7 + innerPts[i][0] * 0.3;
          const py = outerPts[i][1] * 0.7 + innerPts[i][1] * 0.3;
          if (i === 0) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = slash.color;
    ctx.lineWidth = slash.width;
    ctx.beginPath();
    ctx.moveTo(Math.floor(slash.x1 - camX), Math.floor(slash.y1 - camY));
    ctx.lineTo(Math.floor(slash.x2 - camX), Math.floor(slash.y2 - camY));
    ctx.stroke();
    ctx.restore();
  }

  private drawBattleScreenVfx(vfx: BattleVfxState, time: number): void {
    const { ctx } = this;

    if (vfx.phase3Atmosphere) {
      ctx.save();
      ctx.fillStyle = 'rgba(14, 6, 16, 0.24)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      for (let i = 0; i < 20; i++) {
        const px = (i * 37 + Math.floor(time * (14 + (i % 3) * 6))) % (VIEW_WIDTH + 20) - 10;
        const py = VIEW_HEIGHT - ((i * 23 + Math.floor(time * (18 + (i % 4) * 5))) % (VIEW_HEIGHT + 16));
        ctx.globalAlpha = 0.25 + 0.35 * Math.sin(time * 2.5 + i);
        ctx.fillStyle = i % 3 === 0 ? '#ff595e' : '#a88c82';
        ctx.fillRect(px, py, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
      }
      ctx.restore();
    }

    if ((vfx.criticalPulse ?? 0) > 0.01) {
      const pulse = Math.min(1, vfx.criticalPulse ?? 0);
      ctx.save();
      const edge = ctx.createRadialGradient(
        VIEW_WIDTH * 0.5,
        VIEW_HEIGHT * 0.5,
        VIEW_HEIGHT * 0.28,
        VIEW_WIDTH * 0.5,
        VIEW_HEIGHT * 0.5,
        VIEW_WIDTH * 0.62
      );
      edge.addColorStop(0, 'rgba(165, 14, 28, 0)');
      edge.addColorStop(0.65, `rgba(165, 14, 28, ${(pulse * 0.22).toFixed(3)})`);
      edge.addColorStop(1, `rgba(140, 8, 22, ${(pulse * 0.58).toFixed(3)})`);
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      ctx.restore();
    }

    if (vfx.speedlinesAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.65, vfx.speedlinesAlpha);
      ctx.fillStyle = '#f5eedc';
      for (let i = 0; i < 18; i++) {
        const y = ((i * 29 + Math.floor(time * 90)) % (VIEW_HEIGHT - 20)) + 10;
        const x = (i * 97 + Math.floor(time * 520)) % (VIEW_WIDTH + 80);
        const w = 24 + (i % 4) * 18;
        ctx.fillRect(VIEW_WIDTH - x, y, w, 1);
      }
      ctx.restore();
    }

    if (vfx.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, vfx.flashAlpha);
      ctx.fillStyle = vfx.flashColor;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      ctx.restore();
    }

    // 1-2 frame high-contrast impact flash on heavy clashes
    if ((vfx.sakugaInvertFrames ?? 0) > 0) {
      // Anime sakuga impact frame: stark B&W silhouette flash with crimson/white cross-slash beams
      const isAlt = (vfx.sakugaInvertFrames ?? 0) % 2 === 1;
      ctx.save();
      ctx.fillStyle = isAlt ? '#08060b' : '#f7f5f0';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      ctx.translate(VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
      ctx.rotate(-0.42);
      ctx.fillStyle = isAlt ? '#ff2b40' : '#08060b';
      ctx.fillRect(-VIEW_WIDTH, -8, VIEW_WIDTH * 2, 16);
      ctx.fillStyle = isAlt ? '#ffffff' : '#ff2b40';
      ctx.fillRect(-VIEW_WIDTH, -2, VIEW_WIDTH * 2, 4);
      ctx.rotate(0.84);
      ctx.fillStyle = isAlt ? '#ffffff' : '#08060b';
      ctx.fillRect(-VIEW_WIDTH, -4, VIEW_WIDTH * 2, 8);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = isAlt ? '#ffffff' : '#08060b';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, VIEW_WIDTH - 3, VIEW_HEIGHT - 3);
      ctx.restore();
    }

    if (vfx.impactFlashFrames > 0) {
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = vfx.impactFlashColor;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      ctx.restore();
    }

    // Cinema letterbox bars during auto-choreographed cutscenes
    if (vfx.letterboxAlpha > 0.01) {
      const a = Math.min(1, vfx.letterboxAlpha);
      const barH = Math.round(24 * a);
      if (barH > 0) {
        ctx.save();
        ctx.fillStyle = '#06050a';
        ctx.fillRect(0, 0, VIEW_WIDTH, barH);
        ctx.fillRect(0, VIEW_HEIGHT - barH, VIEW_WIDTH, barH);
        ctx.fillStyle = `rgba(229, 184, 105, ${(0.18 * a).toFixed(3)})`;
        ctx.fillRect(0, barH, VIEW_WIDTH, 1);
        ctx.fillRect(0, VIEW_HEIGHT - barH - 1, VIEW_WIDTH, 1);
        ctx.restore();
      }
    }
  }

  private drawEndingAHillScene(time: number, vfx?: BattleVfxState): void {
    const { ctx } = this;
    const hillMode = vfx?.endingAHillMode ?? 'walk';
    const responseT = vfx?.endingAHillResponseT ?? 0;
    const gazing =
      hillMode === 'gaze' ||
      (hillMode === 'accept' && responseT < 0.5) ||
      (hillMode === 'descend' && responseT < 0.35);

    // Prefer the painted golden-dusk backdrop; fall back to the procedural panorama
    // when the bundled image has not finished loading.
    const hillBg = this.spriteRegistry?.getEndingAHillBackground?.();
    const useHillImage = Boolean(hillBg && hillBg.width > 0);
    if (useHillImage) {
      ctx.drawImage(hillBg as HTMLImageElement, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      this.drawEndingAHillDuskOverlays(time, gazing);
    } else {
      this.drawEndingAHillProceduralBase(time, gazing);
    }

    // Asep on the misty path.
    // 'walk' loops quietly up the dirt path (3/4 back view); 'gaze' stops him so he stares at
    // the distant palace while the wedding bell tolls before the final choice. The two choice
    // responses ease out of gaze: 'accept' turns and walks DOWN toward the camera (front view,
    // away from the palace), while 'descend' keeps the back view and squares up toward it.
    let asepSheet: BattleSheetId = 'asep_hill_walk';
    let asepFrame = Math.floor(time * 4.5) % 6;
    let asepX = 136;
    let asepY = 194;
    let asepFacing: 'left' | 'right' = 'right';
    let asepAlpha = 1;

    if (hillMode === 'gaze') {
      asepSheet = 'asep_gaze_castle';
      asepFrame = Math.floor(time * 3.2) % 4;
      asepX = 150;
      asepY = 190;
    } else if (hillMode === 'accept') {
      if (responseT < 0.5) {
        asepSheet = 'asep_gaze_castle';
        asepFrame = Math.floor(time * 3.2) % 4;
        asepX = 150;
        asepY = 190;
      } else {
        // Option 1 ("accept"): walk DOWN toward the camera, away from the palace,
        // matching the maghrib front-view walk sheet.
        const p = Math.min(1, (responseT - 0.5) / 0.5);
        const step = Math.min(1, p / 0.7);
        const tail = Math.max(0, (p - 0.7) / 0.3);
        asepSheet = 'asep_hill_walk_front';
        asepFrame = Math.floor(time * 4.2) % 6;
        asepX = Math.round(150 + (126 - 150) * step + (122 - 126) * tail);
        asepY = Math.round(190 + (224 - 190) * step + (232 - 224) * tail);
        asepAlpha = p;
      }
    } else if (hillMode === 'descend') {
      if (responseT < 0.35) {
        asepSheet = 'asep_gaze_castle';
        asepFrame = Math.floor(time * 3.2) % 4;
        asepX = 150;
        asepY = 190;
      } else {
        const p = Math.min(1, (responseT - 0.35) / 0.35);
        asepSheet = 'asep_hill_walk';
        asepFrame = Math.floor(time * 5.6) % 6;
        asepX = Math.round(150 + (136 - 150) * p);
        asepY = Math.round(190 + (194 - 190) * p);
        asepAlpha = p;
      }
    }

    ctx.globalAlpha = asepAlpha;
    this.drawSpriteFrame(
      { sheet: asepSheet, frame: asepFrame, frameWidth: 64, frameHeight: 64 },
      asepX,
      asepY,
      asepFacing
    );
    ctx.globalAlpha = 1;

    // The painted backdrop already contains the foreground grass and the fallen scabbard,
    // so the procedural versions are only drawn for the fallback panorama.
    if (!useHillImage) {
      // Empty scabbard (sarung golok) lying in the foreground grass on the bottom-right
      ctx.fillStyle = '#232834';
      ctx.fillRect(256, 238, 72, 6);
      ctx.fillStyle = '#9a7b38';
      ctx.fillRect(250, 238, 8, 5);
      ctx.fillRect(322, 237, 8, 7);
      ctx.fillStyle = '#5c422c';
      ctx.fillRect(272, 236, 36, 3);

      // Foreground tall grass blades swaying gently in mountain breeze
      ctx.fillStyle = '#1e2b1a';
      for (let i = 0; i < 36; i++) {
        const gx = (i * 14 + 3) % VIEW_WIDTH;
        const gh = 10 + ((i * 11) % 14);
        const sway = Math.round(Math.sin(time * 1.9 + i * 0.7));
        const topH = Math.ceil(gh * 0.55);
        const baseH = gh - topH;
        ctx.fillRect(gx, VIEW_HEIGHT - baseH, 2, baseH);
        ctx.fillRect(gx + sway, VIEW_HEIGHT - gh, 2, topH);
        ctx.fillRect(gx + 3, VIEW_HEIGHT - Math.floor(gh * 0.7), 2, Math.floor(gh * 0.7));
      }
    }

    // Drifting warm gold-magenta dusk dust motes & floating petals (maghrib light)
    for (let i = 0; i < 24; i++) {
      const mx = (i * 37 + Math.floor(time * (10 + (i % 3) * 3))) % VIEW_WIDTH;
      const my = 70 + ((i * 23 + Math.floor(time * (4 + (i % 2) * 3) + Math.sin(time * 1.4 + i) * 7)) % 180);
      const pulse = 0.26 + 0.3 * Math.sin(time * 2.1 + i * 0.8);
      if (i % 5 === 0) {
        ctx.fillStyle = `rgba(255, 210, 168, ${pulse.toFixed(2)})`;
        ctx.fillRect(mx, my, 2, 1);
      } else if (i % 3 === 0) {
        ctx.fillStyle = `rgba(230, 150, 138, ${pulse.toFixed(2)})`;
        ctx.fillRect(mx, my, 2, 2);
      } else {
        ctx.fillStyle = `rgba(255, 186, 156, ${(pulse + 0.08).toFixed(2)})`;
        ctx.fillRect(mx + Math.round(Math.sin(time + i) * 2), my, i % 4 === 0 ? 2 : 1, 1);
      }
    }
  }

  /**
   * Dynamic golden-dusk overlays layered over the painted bg_ending_a_hill.png backdrop:
   * soft warm valley mist, a flickering citadel tower light and distant wedding-bell ripples.
   */
  private drawEndingAHillDuskOverlays(time: number, gazing: boolean): void {
    const { ctx } = this;

    // Deep red-purple (maghrib) atmospheric wash rising out of the valley:
    // indigo-plum at the ridge line fading into warm magenta & amber near the grass.
    const dusk = ctx.createLinearGradient(0, VIEW_HEIGHT * 0.4, 0, VIEW_HEIGHT);
    dusk.addColorStop(0, 'rgba(180, 92, 128, 0.08)');
    dusk.addColorStop(0.55, 'rgba(140, 64, 112, 0.07)');
    dusk.addColorStop(1, 'rgba(86, 40, 74, 0.14)');
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Soft drifting valley mist bands tinted plum-magenta (gradient edges, no hard rectangles)
    for (let i = 0; i < 4; i++) {
      const bandY = 148 + i * 18;
      const drift = Math.sin(time * (0.18 + i * 0.05) + i * 1.7) * 22;
      const bandH = 26 + (i % 2) * 10;
      const mist = ctx.createLinearGradient(0, bandY - bandH / 2, 0, bandY + bandH / 2);
      mist.addColorStop(0, 'rgba(214, 156, 178, 0)');
      mist.addColorStop(0.5, `rgba(204, 146, 172, ${(0.14 - i * 0.02).toFixed(3)})`);
      mist.addColorStop(1, 'rgba(214, 156, 178, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(-40 + drift, bandY - bandH / 2, VIEW_WIDTH + 80, bandH);
    }

    // Bright warm window in the painted citadel (tower no longer clipped by the top edge)
    const towerX = 382;
    const towerY = 88;

    // Citadel glow bloom
    const bloom = ctx.createRadialGradient(towerX, towerY, 2, towerX, towerY, 34);
    bloom.addColorStop(0, 'rgba(255, 214, 138, 0.34)');
    bloom.addColorStop(0.45, 'rgba(255, 190, 110, 0.14)');
    bloom.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(towerX, towerY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Flickering tower window light
    const windowGlow = 0.82 + Math.sin(time * 2.6) * 0.12 + Math.sin(time * 7.1) * 0.05;
    ctx.fillStyle = `rgba(255, 224, 150, ${Math.min(1, windowGlow).toFixed(2)})`;
    ctx.fillRect(towerX - 2, towerY - 3, 4, 6);

    // Distant wedding-bell ripples expanding from the tower
    const bellCycle = (time * 0.42) % 1;
    const bellRadius = 6 + bellCycle * 16;
    ctx.strokeStyle = `rgba(255, 224, 152, ${(Math.max(0, 1 - bellCycle) * 0.3).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(towerX, towerY, bellRadius, 0, Math.PI * 2);
    ctx.stroke();

    // When Asep stops to gaze, the bell tolls with a fuller, slower golden halo.
    if (gazing) {
      const gazeCycle = (time * 0.55) % 1;
      const gazeRadius = 8 + gazeCycle * 26;
      ctx.strokeStyle = `rgba(255, 236, 176, ${(0.34 * (1 - gazeCycle)).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(towerX, towerY, gazeRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  /** Procedural golden-dusk panorama used as a fallback until bg_ending_a_hill.png loads. */
  private drawEndingAHillProceduralBase(time: number, gazing: boolean): void {
    const { ctx } = this;

    // Deep red-purple (maghrib) sunset sky: indigo-plum fading into warm magenta & amber
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    sky.addColorStop(0, '#221a3a');
    sky.addColorStop(0.4, '#4a2a4a');
    sky.addColorStop(0.72, '#8a4a5a');
    sky.addColorStop(1, '#c07a5e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Distant hazy mountain ridges (plum-magenta silhouettes against the sunset)
    ctx.fillStyle = '#4a3550';
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(75, 108);
    ctx.lineTo(160, 124);
    ctx.lineTo(245, 114);
    ctx.lineTo(340, 126);
    ctx.lineTo(480, 104);
    ctx.lineTo(480, VIEW_HEIGHT);
    ctx.lineTo(0, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3a2a44';
    ctx.beginPath();
    ctx.moveTo(0, 146);
    ctx.lineTo(110, 134);
    ctx.lineTo(210, 148);
    ctx.lineTo(310, 122);
    ctx.lineTo(480, 132);
    ctx.lineTo(480, VIEW_HEIGHT);
    ctx.lineTo(0, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Distant tiered-roof stone palace/citadel on right ridge (warm plum silhouette)
    const cx = 310;
    const cy = 112;
    // Outer wall & corner watchtowers
    ctx.fillStyle = '#6a4650';
    ctx.fillRect(cx + 6, cy - 16, 118, 24);
    ctx.fillRect(cx, cy - 30, 16, 38);
    ctx.fillRect(cx + 116, cy - 28, 16, 36);
    // Central main keep & tiered roofs
    ctx.fillStyle = '#5a3a48';
    ctx.fillRect(cx + 34, cy - 38, 62, 26);
    ctx.fillRect(cx + 48, cy - 58, 34, 24);
    ctx.fillRect(cx + 56, cy - 72, 18, 16);
    // Roofs
    ctx.fillStyle = '#33263f';
    ctx.fillRect(cx - 3, cy - 34, 22, 5);
    ctx.fillRect(cx + 2, cy - 39, 12, 5);
    ctx.fillRect(cx + 113, cy - 32, 22, 5);
    ctx.fillRect(cx + 118, cy - 37, 12, 5);
    ctx.fillRect(cx + 28, cy - 42, 74, 5);
    ctx.fillRect(cx + 42, cy - 61, 46, 5);
    ctx.fillRect(cx + 51, cy - 75, 28, 4);
    ctx.fillRect(cx + 61, cy - 82, 8, 7);

    // Warm glowing upper tower window where Surni looks out + distant wedding-bell aura pulse
    const windowGlow = 0.78 + Math.sin(time * 2.5) * 0.14;
    const bellCycle = (time * 0.42) % 1;
    const bellRadius = 7 + bellCycle * 18;
    const bellAlpha = Math.max(0, (1 - bellCycle) * 0.28);
    ctx.strokeStyle = `rgba(255, 222, 146, ${bellAlpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx + 65, cy - 64, bellRadius, 0, Math.PI * 2);
    ctx.stroke();
    // When Asep stops to gaze at the palace, the bell tolls with a fuller, slower golden halo.
    if (gazing) {
      const gazeCycle = (time * 0.55) % 1;
      const gazeRadius = 9 + gazeCycle * 30;
      ctx.strokeStyle = `rgba(255, 232, 168, ${(0.34 * (1 - gazeCycle)).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 65, cy - 64, gazeRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    ctx.fillStyle = `rgba(255, 222, 142, ${windowGlow.toFixed(2)})`;
    ctx.fillRect(cx + 63, cy - 68, 4, 7);
    ctx.fillStyle = 'rgba(255, 220, 140, 0.24)';
    ctx.fillRect(cx + 58, cy - 71, 14, 13);

    // Festive warm string lights draped along the palace walls
    for (let i = 0; i < 16; i++) {
      const lx = cx + 14 + i * 7;
      const sag = Math.round(Math.sin((i / 15) * Math.PI) * 5);
      const ly = cy - 18 + sag;
      const flicker = 0.72 + Math.sin(time * 3 + i * 0.9) * 0.2;
      ctx.fillStyle = `rgba(255, 214, 128, ${flicker.toFixed(2)})`;
      ctx.fillRect(lx, ly, 2, 2);
    }

    // Misty pine/forest silhouettes below the citadel (dark plum-green in the dusk)
    ctx.fillStyle = '#332a32';
    for (let i = 0; i < 18; i++) {
      const tx = 250 + i * 13;
      const th = 16 + ((i * 7) % 14);
      ctx.fillRect(tx, 132 - th, 10, th + 20);
    }

    // Layered drifting valley mist + continuous parallax mist wisps (warm plum-magenta)
    const mistDrift = Math.floor(Math.sin(time * 0.45) * 14);
    ctx.fillStyle = 'rgba(214, 168, 180, 0.55)';
    ctx.fillRect(140 + mistDrift, 120, 340, 28);
    ctx.fillStyle = 'rgba(196, 150, 168, 0.65)';
    ctx.fillRect(100 - mistDrift, 138, 380, 34);
    ctx.fillStyle = 'rgba(180, 140, 158, 0.5)';
    ctx.fillRect(180 + mistDrift, 158, 300, 30);

    for (let i = 0; i < 4; i++) {
      const bandW = 120 + (i % 2) * 52;
      const speed = 7 + i * 2.5;
      const wx = Math.floor(((time * speed + i * 135) % (VIEW_WIDTH + bandW)) - bandW);
      const wy = 118 + i * 15;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(220, 176, 186, 0.24)' : 'rgba(200, 156, 172, 0.2)';
      ctx.fillRect(wx, wy, bandW, 7);
    }

    // Lush grassy hillside on left-foreground sloping toward the valley (dusk-tinted green)
    ctx.fillStyle = '#3a4030';
    ctx.beginPath();
    ctx.moveTo(0, 134);
    ctx.lineTo(135, 146);
    ctx.lineTo(255, 186);
    ctx.lineTo(480, 212);
    ctx.lineTo(480, VIEW_HEIGHT);
    ctx.lineTo(0, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Darker grassy foreground slope
    ctx.fillStyle = '#282b22';
    ctx.beginPath();
    ctx.moveTo(0, 186);
    ctx.lineTo(190, 206);
    ctx.lineTo(480, 224);
    ctx.lineTo(480, VIEW_HEIGHT);
    ctx.lineTo(0, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Winding dirt path curving from foreground-left into the mist (warm dusk brown)
    ctx.fillStyle = '#6a5444';
    ctx.beginPath();
    ctx.moveTo(88, VIEW_HEIGHT);
    ctx.lineTo(154, VIEW_HEIGHT);
    ctx.lineTo(148, 198);
    ctx.lineTo(195, 166);
    ctx.lineTo(178, 156);
    ctx.lineTo(122, 194);
    ctx.closePath();
    ctx.fill();
  }

  private drawEndingBTragedyScene(time: number): void {
    const { ctx } = this;
    ctx.fillStyle = '#09070d';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Faint floor sheen & soft crimson reflection near Surni
    ctx.fillStyle = '#140f1a';
    ctx.fillRect(0, 196, VIEW_WIDTH, VIEW_HEIGHT - 196);
    ctx.fillStyle = '#38131d';
    ctx.fillRect(0, 196, VIEW_WIDTH, 10);
    const crimsonPulse = 0.14 + 0.05 * Math.sin(time * 1.8);
    ctx.fillStyle = `rgba(148, 28, 46, ${crimsonPulse.toFixed(2)})`;
    ctx.fillRect(236, 198, 36, 7);

    // Breathing cool moonlight spotlight beam from above + subtle volumetric streaks
    const beamBreath = 1 + Math.sin(time * 1.4) * 0.14;
    const beam = ctx.createLinearGradient(0, 0, 0, 212);
    beam.addColorStop(0, `rgba(148, 178, 245, ${(0.06 * beamBreath).toFixed(3)})`);
    beam.addColorStop(0.65, `rgba(164, 192, 255, ${(0.2 * beamBreath).toFixed(3)})`);
    beam.addColorStop(1, `rgba(164, 192, 255, ${(0.04 * beamBreath).toFixed(3)})`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(212, 0);
    ctx.lineTo(268, 0);
    ctx.lineTo(324, 214);
    ctx.lineTo(156, 214);
    ctx.closePath();
    ctx.fill();

    // Subtle volumetric streaks inside moonlight beam
    ctx.fillStyle = `rgba(196, 218, 255, ${(0.055 * beamBreath).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(224, 0);
    ctx.lineTo(234, 0);
    ctx.lineTo(212, 212);
    ctx.lineTo(192, 212);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(250, 0);
    ctx.lineTo(258, 0);
    ctx.lineTo(294, 212);
    ctx.lineTo(278, 212);
    ctx.closePath();
    ctx.fill();

    // Spotlight pool on floor
    ctx.fillStyle = `rgba(182, 206, 255, ${(0.14 * beamBreath).toFixed(3)})`;
    ctx.fillRect(172, 196, 136, 16);

    // Thin rising battle-aftermath smoke / ash wisps near floor edges
    for (let i = 0; i < 6; i++) {
      const baseX = i < 3 ? 64 + i * 42 : 336 + (i - 3) * 44;
      const wispY = 210 - ((time * (10 + i * 2) + i * 33) % 130);
      const wispX = baseX + Math.round(Math.sin(time * 1.1 + i * 1.7) * 8);
      const wispAlpha = Math.max(0, 0.14 * (1 - (210 - wispY) / 130));
      ctx.fillStyle = `rgba(155, 165, 195, ${wispAlpha.toFixed(3)})`;
      ctx.fillRect(wispX, Math.round(wispY), 16 + (i % 3) * 6, 4);
    }

    // Fallen straight guard sword (~15px) beside them + periodic blade glint
    ctx.fillStyle = '#100e18';
    ctx.fillRect(188, 202, 22, 4);
    ctx.fillRect(193, 200, 4, 8);
    ctx.fillStyle = '#d4e0f2';
    ctx.fillRect(195, 203, 13, 3);
    ctx.fillRect(208, 204, 2, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(195, 203, 12, 1);
    ctx.fillStyle = '#c49848';
    ctx.fillRect(194, 201, 2, 6);
    ctx.fillRect(189, 203, 2, 2);
    ctx.fillStyle = '#593824';
    ctx.fillRect(191, 203, 3, 2);

    const glintCycle = (time * 0.45) % 1;
    if (glintCycle < 0.25) {
      const gx = 195 + Math.floor((glintCycle / 0.25) * 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx, 202, 2, 4);
    }

    // Pixel vignette rendered with real battle sprite sheets (Surni resting flat + Asep kneeling in grief)
    this.drawSpriteFrame(
      { sheet: 'surni_down', frame: 5, frameWidth: 64, frameHeight: 64 },
      252,
      206,
      'right'
    );
    const sobFrame = 4 + (Math.floor(time * 2.1) % 2);
    this.drawSpriteFrame(
      { sheet: 'asep_kneel', frame: sobFrame, frameWidth: 64, frameHeight: 64 },
      226,
      206,
      'right'
    );

    // Floating moonlit dust motes & rising crimson/amber aftermath embers (28 particles)
    for (let i = 0; i < 28; i++) {
      if (i % 3 === 0) {
        const ex = 112 + ((i * 31 + Math.round(Math.sin(time * 1.5 + i) * 10)) % 256);
        const ey = 212 - ((i * 23 + Math.floor(time * (13 + (i % 3) * 3))) % 175);
        const eAlpha = 0.28 + 0.34 * Math.sin(time * 2.8 + i);
        ctx.fillStyle = i % 6 === 0
          ? `rgba(255, 178, 120, ${eAlpha.toFixed(2)})`
          : `rgba(255, 122, 134, ${eAlpha.toFixed(2)})`;
        ctx.fillRect(ex, ey, 2, 1);
      } else {
        const mx = 166 + ((i * 23 + Math.floor(time * 5 + Math.sin(time + i) * 4)) % 148);
        const my = 32 + ((i * 29 + Math.floor(time * 8)) % 168);
        const dAlpha = 0.26 + 0.26 * Math.sin(time * 2.0 + i);
        ctx.fillStyle = `rgba(220, 232, 255, ${dAlpha.toFixed(2)})`;
        ctx.fillRect(mx, my, 1, 1);
      }
    }
  }

  private drawEndingBVerticalPanScene(time: number, vfx: BattleVfxState): void {
    const { ctx } = this;
    const rawP = Math.max(0, Math.min(1, vfx.endingBPanProgress ?? 0));
    const easedP = -(Math.cos(Math.PI * rawP) - 1) / 2;
    const scrollY = Math.round((1 - easedP) * 690);

    ctx.save();
    ctx.translate(0, -scrollY);

    // --------------------------------------------------------- Band 4 (y: 0..270): Vast Starry Sky
    const sky = ctx.createLinearGradient(0, 0, 0, 390);
    sky.addColorStop(0, '#040611');
    sky.addColorStop(0.45, '#0a1026');
    sky.addColorStop(0.8, '#131d3d');
    sky.addColorStop(1, '#1d294d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, 410);

    // Subtle diagonal Milky Way stardust band
    for (let i = 0; i < 65; i++) {
      const u = (i * 17) % 100 / 100;
      const mx = Math.floor(u * VIEW_WIDTH + Math.sin(i * 2.7) * 28);
      const my = Math.floor(215 - u * 185 + Math.cos(i * 3.1) * 24);
      const sz = i % 5 === 0 ? 2 : 1;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(176, 198, 255, 0.14)' : 'rgba(224, 232, 255, 0.11)';
      ctx.fillRect(mx, my, sz, sz);
    }

    // ~110 deterministic twinkling stars across upper sky & horizon
    for (let i = 0; i < 110; i++) {
      const sx = (i * 73 + 19) % VIEW_WIDTH;
      const sy = (i * 41 + 11) % 248;
      const twinkle = 0.42 + 0.58 * Math.sin(time * (1.3 + (i % 5) * 0.45) + i * 1.7);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = i % 7 === 0 ? '#ffe7b3' : i % 4 === 0 ? '#b8d4ff' : '#f4f7ff';
      const sz = i % 13 === 0 ? 2 : 1;
      ctx.fillRect(sx, sy, sz, sz);
      if (i % 23 === 0) {
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
      }
    }
    ctx.globalAlpha = 1;

    // Luminous crescent / pale moon with soft concentric halo
    const moonX = 378;
    const moonY = 66;
    const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 64);
    halo.addColorStop(0, 'rgba(232, 240, 255, 0.28)');
    halo.addColorStop(0.45, 'rgba(168, 196, 255, 0.09)');
    halo.addColorStop(1, 'rgba(168, 196, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f4f6ff';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090e22';
    ctx.beginPath();
    ctx.arc(moonX - 5, moonY - 3, 12, 0, Math.PI * 2);
    ctx.fill();

    // Periodic peaceful shooting stars across upper night sky
    const meteorCycle = time % 7.5;
    if (meteorCycle < 1.1) {
      const mp = meteorCycle / 1.1;
      const mx = Math.floor(85 + mp * 195);
      const my = Math.floor(24 + mp * 68);
      ctx.strokeStyle = `rgba(232, 244, 255, ${(1 - mp) * 0.85})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx - 26, my - 9);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx, my, 2, 2);
    }

    // Drifting night cloud wisps
    ctx.fillStyle = 'rgba(26, 38, 72, 0.42)';
    const cloudDrift = Math.floor((time * 4) % (VIEW_WIDTH + 140)) - 120;
    ctx.fillRect(cloudDrift, 92, 92, 5);
    ctx.fillRect(cloudDrift + 16, 88, 54, 4);
    ctx.fillRect(VIEW_WIDTH - cloudDrift - 40, 142, 108, 6);
    ctx.fillRect(VIEW_WIDTH - cloudDrift - 22, 138, 64, 4);

    // --------------------------------------------------------- Band 3 (y: 200..470): Outdoor Night Kingdom Landscape
    // Distant misty mountain ridges
    ctx.fillStyle = '#151e38';
    ctx.beginPath();
    ctx.moveTo(0, 265);
    ctx.lineTo(68, 224);
    ctx.lineTo(148, 252);
    ctx.lineTo(232, 212);
    ctx.lineTo(318, 246);
    ctx.lineTo(404, 218);
    ctx.lineTo(480, 248);
    ctx.lineTo(480, 480);
    ctx.lineTo(0, 480);
    ctx.closePath();
    ctx.fill();

    // Midground dark pine-covered hills
    ctx.fillStyle = '#11192e';
    ctx.beginPath();
    ctx.moveTo(0, 304);
    ctx.lineTo(95, 276);
    ctx.lineTo(188, 298);
    ctx.lineTo(278, 268);
    ctx.lineTo(372, 294);
    ctx.lineTo(480, 278);
    ctx.lineTo(480, 480);
    ctx.lineTo(0, 480);
    ctx.closePath();
    ctx.fill();

    // Winding moonlit valley river with shimmering silver-blue pixel reflections
    ctx.fillStyle = '#162544';
    ctx.beginPath();
    ctx.moveTo(0, 344);
    ctx.quadraticCurveTo(160, 330, 285, 354);
    ctx.quadraticCurveTo(385, 372, 480, 358);
    ctx.lineTo(480, 386);
    ctx.quadraticCurveTo(360, 394, 245, 374);
    ctx.quadraticCurveTo(130, 354, 0, 368);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 24; i++) {
      const rx = (i * 21 + Math.floor(Math.sin(time * 1.4 + i) * 6)) % VIEW_WIDTH;
      const ry = 352 + ((i * 7) % 24);
      const shimmer = 0.25 + 0.45 * Math.sin(time * 2.8 + i * 1.3);
      ctx.fillStyle = `rgba(196, 222, 255, ${shimmer.toFixed(2)})`;
      ctx.fillRect(rx, ry, 6 + (i % 3) * 4, 1);
    }

    // Drifting translucent valley mist bands
    const mistX = Math.floor(Math.sin(time * 0.35) * 16);
    ctx.fillStyle = 'rgba(130, 158, 206, 0.12)';
    ctx.fillRect(-20 + mistX, 316, VIEW_WIDTH + 40, 18);
    ctx.fillStyle = 'rgba(148, 174, 222, 0.09)';
    ctx.fillRect(-20 - mistX, 336, VIEW_WIDTH + 40, 14);

    // Sleeping village / Alun-Alun rooftops in lower valley + warm flickering amber lanterns
    ctx.fillStyle = '#0c1122';
    ctx.fillRect(0, 382, VIEW_WIDTH, 100);
    const villageHouses = [26, 62, 104, 154, 318, 364, 412, 448];
    for (let i = 0; i < villageHouses.length; i++) {
      const hx = villageHouses[i];
      const hy = 380 + (i % 2) * 6;
      ctx.fillStyle = '#090c1a';
      ctx.fillRect(hx, hy, 22, 16);
      ctx.beginPath();
      ctx.moveTo(hx - 3, hy);
      ctx.lineTo(hx + 11, hy - 8);
      ctx.lineTo(hx + 25, hy);
      ctx.closePath();
      ctx.fill();
      // Warm distant lantern window
      const glow = 0.55 + 0.35 * Math.sin(time * 3.1 + i * 1.8);
      ctx.fillStyle = `rgba(255, 198, 104, ${glow.toFixed(2)})`;
      ctx.fillRect(hx + 9, hy + 5, 3, 3);
      ctx.fillStyle = `rgba(255, 182, 82, ${(glow * 0.22).toFixed(2)})`;
      ctx.fillRect(hx + 6, hy + 2, 9, 9);
    }

    // Silhouetted beringin & cemara trees flanking the valley
    const drawTree = (tx: number, ty: number, scale: number): void => {
      ctx.fillStyle = '#070a14';
      ctx.fillRect(tx - 2, ty - 14 * scale, 4, 16 * scale);
      ctx.beginPath();
      ctx.arc(tx, ty - 18 * scale, 11 * scale, 0, Math.PI * 2);
      ctx.arc(tx - 7 * scale, ty - 14 * scale, 7 * scale, 0, Math.PI * 2);
      ctx.arc(tx + 7 * scale, ty - 14 * scale, 7 * scale, 0, Math.PI * 2);
      ctx.fill();
    };
    drawTree(48, 396, 1.15);
    drawTree(136, 404, 0.9);
    drawTree(342, 402, 0.95);
    drawTree(436, 394, 1.2);

    // Warm drifting fireflies across the night valley
    for (let i = 0; i < 14; i++) {
      const fx = (i * 39 + Math.floor(time * 9 + Math.sin(time + i) * 10)) % VIEW_WIDTH;
      const fy = 296 + ((i * 19 + Math.floor(Math.cos(time * 1.3 + i) * 8)) % 118);
      const alpha = 0.35 + 0.55 * Math.sin(time * 3.8 + i * 2.1);
      ctx.fillStyle = `rgba(255, 224, 134, ${Math.max(0.1, alpha).toFixed(2)})`;
      ctx.fillRect(fx, fy, 2, 2);
    }

    // --------------------------------------------------------- Band 2 (y: 440..700): Keraton Tiered Roofs & Upper Hall
    // Distant palace exterior roofline silhouetted against the valley night
    ctx.fillStyle = '#090b16';
    ctx.fillRect(0, 476, VIEW_WIDTH, 224);

    // Side watchtower silhouettes
    ctx.fillRect(28, 434, 42, 48);
    ctx.beginPath();
    ctx.moveTo(20, 434);
    ctx.lineTo(49, 412);
    ctx.lineTo(78, 434);
    ctx.closePath();
    ctx.fill();

    ctx.fillRect(410, 434, 42, 48);
    ctx.beginPath();
    ctx.moveTo(402, 434);
    ctx.lineTo(431, 412);
    ctx.lineTo(460, 434);
    ctx.closePath();
    ctx.fill();

    // Grand central Nusantara tiered joglo/limasan roof
    ctx.beginPath();
    ctx.moveTo(82, 482);
    ctx.lineTo(148, 444);
    ctx.lineTo(332, 444);
    ctx.lineTo(398, 482);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(154, 446);
    ctx.lineTo(240, 404);
    ctx.lineTo(326, 446);
    ctx.closePath();
    ctx.fill();

    // Carved ridge crown ornament (mahkota atap) + soft moonlight rim highlight
    ctx.fillRect(236, 392, 8, 14);
    ctx.fillStyle = 'rgba(176, 204, 255, 0.35)';
    ctx.fillRect(238, 392, 4, 2);
    ctx.strokeStyle = 'rgba(164, 194, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(154, 445);
    ctx.lineTo(240, 404);
    ctx.lineTo(326, 445);
    ctx.stroke();

    // Upper Balairung arched windows & crimson drapes transitioning down into throne room
    for (const wx of [104, 206, 274, 376]) {
      ctx.fillStyle = '#121a34';
      ctx.fillRect(wx - 16, 520, 32, 74);
      ctx.beginPath();
      ctx.arc(wx, 520, 16, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(190, 214, 255, 0.14)';
      ctx.fillRect(wx - 10, 526, 20, 62);
    }

    // --------------------------------------------------------- Band 1 (y: 680..960): Balairung Floor & All 3 Bodies
    ctx.fillStyle = '#0d0914';
    ctx.fillRect(0, 680, VIEW_WIDTH, 280);

    // Tall stone pillars with subtle Nusantara gold-ochre bands
    for (const px of [52, 152, 328, 428]) {
      ctx.fillStyle = '#191324';
      ctx.fillRect(px - 12, 540, 24, 355);
      ctx.fillStyle = '#241c32';
      ctx.fillRect(px - 8, 540, 6, 355);
      ctx.fillStyle = 'rgba(205, 162, 82, 0.22)';
      ctx.fillRect(px - 13, 690, 26, 4);
      ctx.fillRect(px - 13, 882, 26, 8);
    }

    // Dimmed flickering hanging lanterns
    for (let i = 0; i < 2; i++) {
      const lx = i === 0 ? 112 : 368;
      const ly = 720;
      ctx.fillStyle = '#2a2030';
      ctx.fillRect(lx, 560, 1, ly - 560);
      const lGlow = 0.22 + 0.08 * Math.sin(time * 2.4 + i);
      ctx.fillStyle = `rgba(255, 192, 108, ${lGlow.toFixed(2)})`;
      ctx.fillRect(lx - 3, ly, 7, 9);
      ctx.fillStyle = `rgba(255, 176, 84, ${(lGlow * 0.24).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(lx, ly + 4, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Darkened Balairung marble floor & crimson carpet runner
    const floorTop = 886;
    ctx.fillStyle = '#15101d';
    ctx.fillRect(0, floorTop, VIEW_WIDTH, 74);
    ctx.fillStyle = '#36121d';
    ctx.fillRect(0, floorTop + 4, VIEW_WIDTH, 18);
    ctx.fillStyle = 'rgba(205, 162, 82, 0.28)';
    ctx.fillRect(0, floorTop + 4, VIEW_WIDTH, 1);
    ctx.fillRect(0, floorTop + 22, VIEW_WIDTH, 1);

    // Breathing cool moonlight shaft falling across center marble floor
    const beamBreath = 1 + Math.sin(time * 1.4) * 0.14;
    const beam = ctx.createLinearGradient(0, 640, 0, 908);
    beam.addColorStop(0, `rgba(148, 178, 245, ${(0.04 * beamBreath).toFixed(3)})`);
    beam.addColorStop(0.7, `rgba(164, 192, 255, ${(0.16 * beamBreath).toFixed(3)})`);
    beam.addColorStop(1, `rgba(164, 192, 255, ${(0.03 * beamBreath).toFixed(3)})`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(204, 640);
    ctx.lineTo(276, 640);
    ctx.lineTo(356, 908);
    ctx.lineTo(124, 908);
    ctx.closePath();
    ctx.fill();

    // Subtle volumetric streaks inside lower Balairung moonlight beam
    ctx.fillStyle = `rgba(196, 218, 255, ${(0.05 * beamBreath).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(222, 640);
    ctx.lineTo(234, 640);
    ctx.lineTo(208, 908);
    ctx.lineTo(186, 908);
    ctx.closePath();
    ctx.fill();

    // Positions relative to Balairung center view (world ~455 -> screen 240)
    const camRef = 455 - VIEW_WIDTH * 0.5;
    const surniScreenX = Math.round((vfx.endingBSurniX ?? 480) - camRef);
    const asepScreenX = Math.round((vfx.endingBAsepX ?? 456) - camRef);
    const raphScreenX = Math.round((vfx.endingBBramaX ?? 538) - camRef);
    const bodyGroundY = 906;

    // Fallen weapons glinting faintly on the marble floor
    this.drawDroppedProp(
      { kind: 'asep_golok', x: asepScreenX - 24, y: bodyGroundY - 3, vx: 0, vy: 0, rotation: 0, vRot: 0, bounced: true, groundY: bodyGroundY },
      0,
      0
    );
    this.drawDroppedProp(
      { kind: 'brama_sword', x: raphScreenX + 26, y: bodyGroundY - 2, vx: 0, vy: 0, rotation: 0, vRot: 0, bounced: true, groundY: bodyGroundY },
      0,
      0
    );

    // All three characters collapsed motionless on the Balairung marble floor
    this.drawSpriteFrame(
      { sheet: 'surni_dying', frame: 5, frameWidth: 64, frameHeight: 64 },
      surniScreenX,
      bodyGroundY,
      'left'
    );
    this.drawSpriteFrame(
      { sheet: 'asep_p3_death', frame: 7, frameWidth: 64, frameHeight: 64 },
      asepScreenX,
      bodyGroundY,
      'right'
    );
    this.drawSpriteFrame(
      { sheet: 'brama_p3_death', frame: 5, frameWidth: 80, frameHeight: 64 },
      raphScreenX,
      bodyGroundY,
      'left'
    );

    // Thin rising battle-aftermath smoke wisps & dust/crimson embers in Balairung beam (28 particles)
    for (let i = 0; i < 6; i++) {
      const baseX = i < 3 ? 64 + i * 44 : 336 + (i - 3) * 44;
      const wispY = 910 - ((time * (10 + i * 2) + i * 33) % 150);
      const wispX = baseX + Math.round(Math.sin(time * 1.1 + i * 1.7) * 8);
      const wispAlpha = Math.max(0, 0.12 * (1 - (910 - wispY) / 150));
      ctx.fillStyle = `rgba(155, 165, 195, ${wispAlpha.toFixed(3)})`;
      ctx.fillRect(wispX, Math.round(wispY), 16 + (i % 3) * 6, 4);
    }
    for (let i = 0; i < 28; i++) {
      if (i % 3 === 0) {
        const ex = 112 + ((i * 31 + Math.round(Math.sin(time * 1.5 + i) * 10)) % 256);
        const ey = 912 - ((i * 25 + Math.floor(time * (12 + (i % 3) * 3))) % 190);
        const eAlpha = 0.25 + 0.32 * Math.sin(time * 2.7 + i);
        ctx.fillStyle = i % 6 === 0
          ? `rgba(255, 178, 120, ${eAlpha.toFixed(2)})`
          : `rgba(255, 122, 134, ${eAlpha.toFixed(2)})`;
        ctx.fillRect(ex, ey, 2, 1);
      } else {
        const dx = 150 + ((i * 29 + Math.floor(time * 5 + Math.sin(time + i) * 4)) % 180);
        const dy = 730 + ((i * 21 + Math.floor(time * 7)) % 165);
        const dAlpha = 0.24 + 0.22 * Math.sin(time * 2.0 + i);
        ctx.fillStyle = `rgba(216, 228, 255, ${dAlpha.toFixed(2)})`;
        ctx.fillRect(dx, dy, 1, 1);
      }
    }

    ctx.restore();
  }

  private drawEndingAVerticalPanScene(time: number, vfx: BattleVfxState): void {
    const { ctx } = this;
    const rawP = Math.max(0, Math.min(1, vfx.endingAPanProgress ?? 0));
    const easedP = -(Math.cos(Math.PI * rawP) - 1) / 2;
    const scrollY = Math.round((1 - easedP) * 690);

    ctx.save();
    ctx.translate(0, -scrollY);

    // --------------------------------------------------------- Unified Sky Backdrop (y: 0..760)
    // Seamless deep red-purple (maghrib) gradient: indigo-night at top down into a warm
    // amber-magenta valley horizon, held consistent for the whole vertical pan.
    const sky = ctx.createLinearGradient(0, 0, 0, 740);
    sky.addColorStop(0, '#140f28');
    sky.addColorStop(0.24, '#2a1c3a');
    sky.addColorStop(0.52, '#5a2f52');
    sky.addColorStop(0.76, '#a4555e');
    sky.addColorStop(1, '#d89a6a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, 760);

    // --------------------------------------------------------- Band 4 (y: 0..270): Serene Twilight Sky & Veiled Moon
    for (let i = 0; i < 65; i++) {
      const sx = (i * 71 + 13) % VIEW_WIDTH;
      const sy = (i * 37 + 9) % 210;
      const fadeTop = Math.max(0, 1 - sy / 210);
      const twinkle = (0.35 + 0.55 * Math.sin(time * (1.2 + (i % 4) * 0.4) + i)) * fadeTop;
      if (twinkle <= 0.04) {
        continue;
      }
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = i % 6 === 0 ? '#ffe6c2' : '#f0d8e0';
      ctx.fillRect(sx, sy, i % 15 === 0 ? 2 : 1, i % 15 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    // Veiled crescent moon in upper-right maghrib haze
    const moonX = 368;
    const moonY = 74;
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 58);
    moonHalo.addColorStop(0, 'rgba(240, 214, 224, 0.24)');
    moonHalo.addColorStop(0.5, 'rgba(214, 168, 190, 0.09)');
    moonHalo.addColorStop(1, 'rgba(214, 168, 190, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 240, 224, 0.9)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1c32';
    ctx.beginPath();
    ctx.arc(moonX - 4, moonY - 2, 11, 0, Math.PI * 2);
    ctx.fill();

    // Soft drifting dusk cloud ribbons across Band 4 & Band 3 (warm rose-plum)
    const cloudShift = Math.floor((time * 4.5) % (VIEW_WIDTH + 160)) - 140;
    ctx.fillStyle = 'rgba(220, 170, 180, 0.14)';
    ctx.fillRect(cloudShift, 118, 110, 6);
    ctx.fillRect(cloudShift + 18, 113, 66, 5);
    ctx.fillRect(VIEW_WIDTH - cloudShift - 60, 178, 128, 7);
    ctx.fillRect(VIEW_WIDTH - cloudShift - 36, 173, 76, 5);

    // --------------------------------------------------------- Band 3 (y: 200..470): Misty Mountain Ridges & Wind Petals
    // Far misty ridge (plum silhouette)
    ctx.fillStyle = '#4a3550';
    ctx.beginPath();
    ctx.moveTo(0, 316);
    ctx.lineTo(72, 274);
    ctx.lineTo(156, 302);
    ctx.lineTo(246, 260);
    ctx.lineTo(340, 294);
    ctx.lineTo(426, 268);
    ctx.lineTo(480, 292);
    ctx.lineTo(480, 520);
    ctx.lineTo(0, 520);
    ctx.closePath();
    ctx.fill();

    // Mid mountain ridge
    ctx.fillStyle = '#5a3a50';
    ctx.beginPath();
    ctx.moveTo(0, 368);
    ctx.lineTo(86, 342);
    ctx.lineTo(182, 364);
    ctx.lineTo(278, 326);
    ctx.lineTo(382, 356);
    ctx.lineTo(480, 336);
    ctx.lineTo(480, 560);
    ctx.lineTo(0, 560);
    ctx.closePath();
    ctx.fill();

    // Distant tiny birds gliding calmly across the misty ridge
    for (let b = 0; b < 4; b++) {
      const bx = (80 + b * 44 + Math.floor(time * 7)) % VIEW_WIDTH;
      const by = 276 + b * 14 + Math.round(Math.sin(time * 2.2 + b) * 3);
      const wing = Math.sin(time * 5 + b) > 0 ? -1 : 1;
      ctx.fillStyle = 'rgba(28, 36, 52, 0.55)';
      ctx.fillRect(bx, by, 2, 1);
      ctx.fillRect(bx - 2, by + wing, 2, 1);
      ctx.fillRect(bx + 2, by + wing, 2, 1);
    }

    // Soft drifting mountain mist veil between Band 3 & Band 2 (warm plum-magenta)
    const bandMist = Math.floor(Math.sin(time * 0.4) * 16);
    ctx.fillStyle = 'rgba(214, 168, 178, 0.26)';
    ctx.fillRect(-30 + bandMist, 410, VIEW_WIDTH + 60, 38);
    ctx.fillStyle = 'rgba(200, 154, 170, 0.22)';
    ctx.fillRect(-30 - bandMist, 442, VIEW_WIDTH + 60, 44);

    // --------------------------------------------------------- Band 2 (y: 440..700): Distant Citadel with Wedding Lights
    // Hazy mountain backdrop supporting the citadel (warm plum)
    ctx.fillStyle = '#7a4a5a';
    ctx.beginPath();
    ctx.moveTo(0, 558);
    ctx.lineTo(95, 536);
    ctx.lineTo(190, 554);
    ctx.lineTo(304, 514);
    ctx.lineTo(480, 526);
    ctx.lineTo(480, 760);
    ctx.lineTo(0, 760);
    ctx.closePath();
    ctx.fill();

    // Distant Nusantara stone palace/citadel perched on right ridge
    const cx = 310;
    const cy = 516;
    ctx.fillStyle = '#7a5a62';
    ctx.fillRect(cx + 6, cy - 16, 118, 24);
    ctx.fillRect(cx, cy - 30, 16, 38);
    ctx.fillRect(cx + 116, cy - 28, 16, 36);
    ctx.fillStyle = '#6a4650';
    ctx.fillRect(cx + 34, cy - 38, 62, 26);
    ctx.fillRect(cx + 48, cy - 58, 34, 24);
    ctx.fillRect(cx + 56, cy - 72, 18, 16);
    // Tiered roofs
    ctx.fillStyle = '#33263f';
    ctx.fillRect(cx - 3, cy - 34, 22, 5);
    ctx.fillRect(cx + 2, cy - 39, 12, 5);
    ctx.fillRect(cx + 113, cy - 32, 22, 5);
    ctx.fillRect(cx + 118, cy - 37, 12, 5);
    ctx.fillRect(cx + 28, cy - 42, 74, 5);
    ctx.fillRect(cx + 42, cy - 61, 46, 5);
    ctx.fillRect(cx + 51, cy - 75, 28, 4);
    ctx.fillRect(cx + 61, cy - 82, 8, 7);

    // Lone glowing tower window where Surni looks out + distant wedding-bell aura pulse
    const towerGlow = 0.78 + Math.sin(time * 2.5) * 0.14;
    const bellCycle = (time * 0.42) % 1;
    const bellRadius = 7 + bellCycle * 18;
    const bellAlpha = Math.max(0, (1 - bellCycle) * 0.28);
    ctx.strokeStyle = `rgba(255, 222, 146, ${bellAlpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx + 65, cy - 64, bellRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 222, 142, ${towerGlow.toFixed(2)})`;
    ctx.fillRect(cx + 63, cy - 68, 4, 7);
    ctx.fillStyle = 'rgba(255, 220, 140, 0.24)';
    ctx.fillRect(cx + 58, cy - 71, 14, 13);

    // Warm wedding string lights draped along the palace walls
    for (let i = 0; i < 16; i++) {
      const lx = cx + 14 + i * 7;
      const sag = Math.round(Math.sin((i / 15) * Math.PI) * 5);
      const ly = cy - 18 + sag;
      const flicker = 0.72 + Math.sin(time * 3 + i * 0.9) * 0.2;
      ctx.fillStyle = `rgba(255, 214, 128, ${flicker.toFixed(2)})`;
      ctx.fillRect(lx, ly, 2, 2);
    }

    // Misty pine forest silhouettes below citadel (dark plum-green at dusk)
    ctx.fillStyle = '#332a32';
    for (let i = 0; i < 20; i++) {
      const tx = 230 + i * 13;
      const th = 16 + ((i * 7) % 14);
      ctx.fillRect(tx, 548 - th, 10, th + 28);
    }

    // Layered drifting valley fog + continuous parallax mist wisps (warm plum-magenta)
    const valleyMist = Math.floor(Math.sin(time * 0.45) * 14);
    ctx.fillStyle = 'rgba(214, 168, 180, 0.52)';
    ctx.fillRect(110 + valleyMist, 536, 370, 32);
    ctx.fillStyle = 'rgba(200, 154, 170, 0.62)';
    ctx.fillRect(80 - valleyMist, 560, 400, 42);
    ctx.fillStyle = 'rgba(184, 142, 160, 0.5)';
    ctx.fillRect(150 + valleyMist, 594, 330, 56);
    for (let i = 0; i < 4; i++) {
      const bandW = 120 + (i % 2) * 52;
      const speed = 7 + i * 2.5;
      const wx = Math.floor(((time * speed + i * 135) % (VIEW_WIDTH + bandW)) - bandW);
      const wy = 536 + i * 16;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(220, 176, 186, 0.22)' : 'rgba(200, 156, 172, 0.18)';
      ctx.fillRect(wx, wy, bandW, 7);
    }

    // --------------------------------------------------------- Band 1 (y: 680..960): Misty Hill, Asep & Empty Scabbard
    // Atmospheric horizon bridge connecting Band 2's misty valley to Band 1's hillside
    ctx.fillStyle = 'rgba(120, 70, 100, 0.4)';
    ctx.beginPath();
    ctx.moveTo(0, 724);
    ctx.lineTo(140, 706);
    ctx.lineTo(285, 722);
    ctx.lineTo(410, 700);
    ctx.lineTo(480, 712);
    ctx.lineTo(480, 780);
    ctx.lineTo(0, 780);
    ctx.closePath();
    ctx.fill();

    // Soft warm glow from distant wedding lanterns diffusing through valley mist
    const horizonGlow = ctx.createRadialGradient(368, 706, 4, 368, 706, 76);
    horizonGlow.addColorStop(0, `rgba(255, 220, 148, ${(0.16 + Math.sin(time * 2.1) * 0.03).toFixed(3)})`);
    horizonGlow.addColorStop(1, 'rgba(255, 220, 148, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(280, 660, 180, 96);

    ctx.fillStyle = 'rgba(200, 154, 170, 0.42)';
    ctx.fillRect(110 - valleyMist, 718, 370, 26);

    // Lush misty hillside sloping toward valley (dusk-tinted green)
    ctx.fillStyle = '#3a4030';
    ctx.beginPath();
    ctx.moveTo(0, 710);
    ctx.lineTo(135, 728);
    ctx.lineTo(255, 782);
    ctx.lineTo(480, 816);
    ctx.lineTo(480, 960);
    ctx.lineTo(0, 960);
    ctx.closePath();
    ctx.fill();

    // Darker foreground grass slope
    ctx.fillStyle = '#282b22';
    ctx.beginPath();
    ctx.moveTo(0, 816);
    ctx.lineTo(190, 846);
    ctx.lineTo(480, 876);
    ctx.lineTo(480, 960);
    ctx.lineTo(0, 960);
    ctx.closePath();
    ctx.fill();

    // Winding dirt path curving into the valley mist (warm dusk brown)
    ctx.fillStyle = '#6a5444';
    ctx.beginPath();
    ctx.moveTo(88, 960);
    ctx.lineTo(154, 960);
    ctx.lineTo(148, 842);
    ctx.lineTo(195, 796);
    ctx.lineTo(178, 782);
    ctx.lineTo(122, 838);
    ctx.closePath();
    ctx.fill();

    // Unarmed Asep (front view): walks DOWN the misty dirt path toward the camera,
    // away from the palace, without golok/scabbard, waist satchel visible as he descends.
    const walkEndP = 0.14;
    const walkT = rawP <= 0 ? 0 : Math.min(1, rawP / walkEndP);
    const hillAsepX = Math.round(152 + (120 - 152) * walkT);
    const hillAsepY = Math.round(820 + (888 - 820) * walkT);
    const hillFrame = Math.floor(time * 4.5) % 6;
    this.drawSpriteFrame(
      { sheet: 'asep_hill_walk_front', frame: hillFrame, frameWidth: 64, frameHeight: 64 },
      hillAsepX,
      hillAsepY,
      'right'
    );

    // Empty scabbard (sarung golok) resting in foreground grass
    ctx.fillStyle = '#232834';
    ctx.fillRect(256, 908, 72, 6);
    ctx.fillStyle = '#9a7b38';
    ctx.fillRect(250, 908, 8, 5);
    ctx.fillRect(322, 907, 8, 7);
    ctx.fillStyle = '#5c422c';
    ctx.fillRect(272, 906, 36, 3);

    // Foreground tall grass blades swaying slightly
    ctx.fillStyle = '#1e2b1a';
    for (let i = 0; i < 36; i++) {
      const gx = (i * 14 + 3) % VIEW_WIDTH;
      const gh = 10 + ((i * 11) % 14);
      const sway = Math.round(Math.sin(time * 1.6 + i * 0.7));
      ctx.fillRect(gx + sway, 960 - gh, 2, gh);
      ctx.fillRect(gx + 3, 960 - Math.floor(gh * 0.7), 2, Math.floor(gh * 0.7));
    }

    // Warm gold-magenta dusk petals & mist motes drifting across all vertical bands
    for (let i = 0; i < 26; i++) {
      const px = (i * 47 + Math.floor(time * 13 + Math.sin(time * 0.9 + i) * 14)) % VIEW_WIDTH;
      const py = 960 - ((i * 39 + Math.floor(time * 11)) % 920);
      const pAlpha = 0.28 + 0.32 * Math.sin(time * 2.1 + i);
      ctx.fillStyle = i % 3 === 0 ? `rgba(255, 206, 166, ${pAlpha.toFixed(2)})` : `rgba(228, 152, 156, ${pAlpha.toFixed(2)})`;
      ctx.fillRect(px, py, i % 4 === 0 ? 3 : 2, 1);
    }

    ctx.restore();
  }

  private drawEndingCVerticalPanScene(time: number, vfx: BattleVfxState): void {
    const { ctx } = this;
    const rawP = Math.max(0, Math.min(1, vfx.endingCPanProgress ?? 0));
    const easedP = -(Math.cos(Math.PI * rawP) - 1) / 2;
    const scrollY = Math.round((1 - easedP) * 690);

    ctx.save();
    ctx.translate(0, -scrollY);

    // --------------------------------------------------------- Unified Golden Dawn Sky (y: 0..760)
    const sky = ctx.createLinearGradient(0, 0, 0, 740);
    sky.addColorStop(0, '#274268');
    sky.addColorStop(0.24, '#5a6e8c');
    sky.addColorStop(0.5, '#c88b74');
    sky.addColorStop(0.75, '#f2b872');
    sky.addColorStop(1, '#fce2a6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, 760);

    // --------------------------------------------------------- Band 4 (y: 0..270): Rising Dawn Sun, Sunbeams & Birds
    const sunX = 296;
    const sunY = 178;
    const sunHalo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
    sunHalo.addColorStop(0, 'rgba(255, 248, 212, 0.72)');
    sunHalo.addColorStop(0.35, 'rgba(255, 214, 128, 0.34)');
    sunHalo.addColorStop(0.7, 'rgba(244, 162, 104, 0.12)');
    sunHalo.addColorStop(1, 'rgba(244, 162, 104, 0)');
    ctx.fillStyle = sunHalo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
    ctx.fill();

    // Subtle diagonal morning sunbeams
    ctx.save();
    ctx.globalAlpha = 0.08 + Math.sin(time * 0.9) * 0.02;
    ctx.fillStyle = '#fff3c4';
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      const spread = -110 + r * 72;
      ctx.moveTo(sunX - 10, sunY);
      ctx.lineTo(sunX + spread - 36, 460);
      ctx.lineTo(sunX + spread + 18, 460);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Rising sun disc
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Drifting golden-peach morning clouds
    const cloudShift = Math.floor((time * 5.2) % (VIEW_WIDTH + 180)) - 150;
    ctx.fillStyle = 'rgba(255, 225, 186, 0.34)';
    ctx.fillRect(cloudShift, 94, 118, 7);
    ctx.fillRect(cloudShift + 22, 88, 74, 6);
    ctx.fillRect(VIEW_WIDTH - cloudShift - 84, 136, 134, 7);
    ctx.fillRect(VIEW_WIDTH - cloudShift - 58, 130, 82, 6);
    ctx.fillStyle = 'rgba(255, 238, 206, 0.28)';
    ctx.fillRect(((cloudShift + 240) % (VIEW_WIDTH + 140)) - 100, 212, 98, 6);

    // Pairs of birds gliding across the dawn sky
    for (let b = 0; b < 5; b++) {
      const bx = (64 + b * 46 + Math.floor(time * 9)) % VIEW_WIDTH;
      const by = 104 + b * 15 + Math.round(Math.sin(time * 2.4 + b) * 3);
      const wing = Math.sin(time * 5.4 + b) > 0 ? -1 : 1;
      ctx.fillStyle = 'rgba(72, 48, 56, 0.65)';
      ctx.fillRect(bx, by, 2, 1);
      ctx.fillRect(bx - 2, by + wing, 2, 1);
      ctx.fillRect(bx + 2, by + wing, 2, 1);
    }

    // --------------------------------------------------------- Band 3 (y: 230..500): Sunlit Misty Ridges & Palace Spires
    ctx.fillStyle = '#9c7874';
    ctx.beginPath();
    ctx.moveTo(0, 326);
    ctx.lineTo(84, 286);
    ctx.lineTo(176, 314);
    ctx.lineTo(270, 274);
    ctx.lineTo(368, 308);
    ctx.lineTo(480, 284);
    ctx.lineTo(480, 520);
    ctx.lineTo(0, 520);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7c6266';
    ctx.beginPath();
    ctx.moveTo(0, 392);
    ctx.lineTo(96, 362);
    ctx.lineTo(192, 386);
    ctx.lineTo(304, 348);
    ctx.lineTo(408, 376);
    ctx.lineTo(480, 358);
    ctx.lineTo(480, 580);
    ctx.lineTo(0, 580);
    ctx.closePath();
    ctx.fill();

    // Warm morning mist band
    const morningMist = Math.floor(Math.sin(time * 0.42) * 16);
    ctx.fillStyle = 'rgba(255, 228, 186, 0.28)';
    ctx.fillRect(-30 + morningMist, 426, VIEW_WIDTH + 60, 38);
    ctx.fillStyle = 'rgba(255, 214, 174, 0.22)';
    ctx.fillRect(-30 - morningMist, 456, VIEW_WIDTH + 60, 44);

    // --------------------------------------------------------- Band 2 (y: 470..710): Palace Tiered Roofs Bathed in Dawn Gold
    ctx.fillStyle = '#6c585c';
    ctx.beginPath();
    ctx.moveTo(0, 588);
    ctx.lineTo(120, 560);
    ctx.lineTo(240, 578);
    ctx.lineTo(360, 548);
    ctx.lineTo(480, 566);
    ctx.lineTo(480, 740);
    ctx.lineTo(0, 740);
    ctx.closePath();
    ctx.fill();

    // Nusantara palace silhouette catching warm gold rim highlights
    const px = 290;
    const py = 562;
    ctx.fillStyle = '#5c4b52';
    ctx.fillRect(px + 8, py - 18, 132, 30);
    ctx.fillRect(px, py - 34, 18, 46);
    ctx.fillRect(px + 130, py - 32, 18, 44);
    ctx.fillRect(px + 42, py - 44, 64, 30);
    ctx.fillRect(px + 58, py - 64, 32, 22);
    // Tiered roofs with sunlit gold eaves
    ctx.fillStyle = '#3c313b';
    ctx.fillRect(px - 4, py - 38, 26, 6);
    ctx.fillRect(px + 126, py - 36, 26, 6);
    ctx.fillRect(px + 34, py - 49, 80, 6);
    ctx.fillRect(px + 50, py - 68, 48, 5);
    ctx.fillRect(px + 64, py - 78, 20, 10);
    ctx.fillStyle = '#f5ca7a';
    ctx.fillRect(px - 4, py - 39, 26, 1);
    ctx.fillRect(px + 126, py - 37, 26, 1);
    ctx.fillRect(px + 34, py - 50, 80, 1);
    ctx.fillRect(px + 50, py - 69, 48, 1);

    // Sunlit cypress & garden trees below palace
    ctx.fillStyle = '#384c3a';
    for (let i = 0; i < 18; i++) {
      const tx = 18 + i * 26;
      const th = 22 + ((i * 9) % 16);
      ctx.fillRect(tx, 694 - th, 16, th + 24);
    }

    // --------------------------------------------------------- Band 1 (y: 690..960): Sunlit Palace Terrace, Asep & Surni
    const terraceGrad = ctx.createLinearGradient(0, 680, 0, 960);
    terraceGrad.addColorStop(0, '#fae0a8');
    terraceGrad.addColorStop(0.35, '#8a7a72');
    terraceGrad.addColorStop(0.55, '#594e50');
    terraceGrad.addColorStop(1, '#362e34');
    ctx.fillStyle = terraceGrad;
    ctx.fillRect(0, 680, VIEW_WIDTH, 280);

    // Stone balustrade overlooking the morning garden
    ctx.fillStyle = '#6c5d5c';
    ctx.fillRect(0, 774, VIEW_WIDTH, 8);
    ctx.fillStyle = '#c4a688';
    ctx.fillRect(0, 773, VIEW_WIDTH, 2);
    for (let bx = 12; bx < VIEW_WIDTH; bx += 24) {
      ctx.fillStyle = '#574a4b';
      ctx.fillRect(bx, 782, 8, 22);
      ctx.fillStyle = '#8b776d';
      ctx.fillRect(bx, 782, 2, 22);
    }

    // Warm stone terrace floor
    ctx.fillStyle = '#473d42';
    ctx.fillRect(0, 804, VIEW_WIDTH, 156);
    ctx.fillStyle = '#5c4e50';
    ctx.fillRect(0, 804, VIEW_WIDTH, 6);
    for (let tx = 0; tx < VIEW_WIDTH; tx += 40) {
      ctx.fillStyle = 'rgba(255, 224, 166, 0.08)';
      ctx.fillRect(tx, 810, 38, 150);
    }

    // Garden lotus pillars & fading morning lanterns on both sides
    for (const lx of [76, 404]) {
      ctx.fillStyle = '#544649';
      ctx.fillRect(lx - 8, 742, 16, 62);
      ctx.fillStyle = '#b99362';
      ctx.fillRect(lx - 10, 736, 20, 6);
      const glow = 0.45 + Math.sin(time * 2.2 + lx) * 0.12;
      ctx.fillStyle = `rgba(255, 224, 146, ${glow.toFixed(2)})`;
      ctx.fillRect(lx - 4, 744, 8, 10);
    }

    // Soft dawn halo behind Asep & Surni on the terrace
    const reunionGlow = ctx.createRadialGradient(240, 840, 8, 240, 840, 62);
    reunionGlow.addColorStop(0, 'rgba(255, 232, 166, 0.22)');
    reunionGlow.addColorStop(1, 'rgba(255, 232, 166, 0)');
    ctx.fillStyle = reunionGlow;
    ctx.fillRect(178, 778, 124, 124);

    // Asep & Surni standing together in the morning breeze (frames 5..9 of asep_surni_reunion)
    const reunionFrame = 5 + (Math.floor(time * 3.4) % 5);
    const drawnReunion = this.drawSpriteFrame(
      { sheet: 'asep_surni_reunion', frame: reunionFrame, frameWidth: 96, frameHeight: 64 },
      240,
      862,
      'right'
    );
    if (!drawnReunion) {
      this.drawCharacter('asep', 226, 862, 'right', false, 0, time, 'idle', true);
      this.drawCharacter('surni', 256, 862, 'left', false, 0, time, 'idle', true);
    }

    // Foreground lotus blossoms & golden dawn motes rising across all bands
    ctx.fillStyle = '#2d3b2d';
    ctx.fillRect(0, 932, VIEW_WIDTH, 28);
    for (let lx = 24; lx < VIEW_WIDTH; lx += 54) {
      const sway = Math.round(Math.sin(time * 1.4 + lx * 0.05));
      ctx.fillStyle = '#f7c5d2';
      ctx.fillRect(lx + sway, 930, 5, 3);
      ctx.fillStyle = '#fff3f6';
      ctx.fillRect(lx + 1 + sway, 929, 3, 2);
      ctx.fillStyle = '#f5d076';
      ctx.fillRect(lx + 2 + sway, 931, 1, 1);
    }
    for (let i = 0; i < 30; i++) {
      const mx = (i * 43 + Math.floor(time * 10 + Math.sin(time * 0.8 + i) * 12)) % VIEW_WIDTH;
      const my = 960 - ((i * 37 + Math.floor(time * 14)) % 920);
      const mAlpha = 0.34 + 0.38 * Math.sin(time * 2.4 + i);
      ctx.fillStyle = i % 3 === 0 ? `rgba(255, 198, 212, ${mAlpha.toFixed(2)})` : `rgba(255, 232, 166, ${mAlpha.toFixed(2)})`;
      ctx.fillRect(mx, my, i % 4 === 0 ? 3 : 2, 2);
    }

    ctx.restore();
  }
}
