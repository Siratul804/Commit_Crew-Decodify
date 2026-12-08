import { GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Haunted palace ghost: floats up and down in a sine wave while gliding
 * horizontally between designated boundaries.
 */
export class Ghost extends Enemy {
  private dir = -1;
  private readonly minX: number;
  private readonly maxX: number;
  private readonly baseY: number;
  private readonly phase: number;

  constructor(scene: GameScene, x: number, y: number, rangeTiles = 3, speed = 64) {
    super(scene, x, y, TEX.ghost, 0);
    // Add to the physics group before configuring gravity so group defaults don't override it.
    scene.groups.enemies.add(this);

    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(22, 26);
    this.body.setOffset(11, 9);

    const span = Math.max(1, rangeTiles) * GAME.TILE_SIZE;
    this.minX = x - span;
    this.maxX = x + span;
    this.baseY = y;
    this.phase = (x * 0.03) % (Math.PI * 2);
    this.speed = speed;
    this.points = 120;
  }

  protected tick(time: number, _delta: number): void {
    if (this.body.blocked.left || this.x <= this.minX) this.dir = 1;
    if (this.body.blocked.right || this.x >= this.maxX) this.dir = -1;

    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir < 0);

    // Smooth vertical bobbing without fighting Arcade physics separation.
    const targetY = this.baseY + Math.sin(time * 0.004 + this.phase) * 14;
    this.setVelocityY((targetY - this.y) * 6);
  }
}
