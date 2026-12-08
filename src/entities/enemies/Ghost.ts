import { GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A floating ghost: drifts side to side inside `range` tiles of its spawn
 * point while bobbing up and down. Ignores gravity and walls.
 */
export class Ghost extends Enemy {
  taunt = 'Boooo! Leave this palace!\nGopal: I would, if you stopped blocking the way!';
  private dir = 1;
  private readonly homeX: number;
  private readonly rangePx: number;
  private readonly phase = Math.random() * Math.PI * 2;

  constructor(scene: GameScene, x: number, y: number, range = 3) {
    super(scene, x, y, TEX.ghost, 0);
    this.homeX = x;
    this.rangePx = range * GAME.TILE_SIZE;
    this.body.setAllowGravity(false);
    this.body.setSize(26, 34);
    this.body.setOffset(11, 8);
    this.speed = 40;
    this.points = 150;
    this.setAlpha(0.92);
    scene.groups.enemies.add(this);
    this.body.setAllowGravity(false);
  }

  protected tick(time: number): void {
    if (this.x > this.homeX + this.rangePx) this.dir = -1;
    if (this.x < this.homeX - this.rangePx) this.dir = 1;
    this.setVelocityX(this.dir * this.speed);
    this.setVelocityY(Math.cos(time / 380 + this.phase) * 34);
    this.setFlipX(this.dir > 0);
  }
}
