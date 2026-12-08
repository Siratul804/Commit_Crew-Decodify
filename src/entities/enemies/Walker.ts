import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * The simplest enemy: walks, turns at walls, turns at ledges.
 *
 * It queries the level's solid grid instead of raycasting, which is cheap and
 * easy to reason about. Copy this class to make your own patrol enemy.
 */
export class Walker extends Enemy {
  private dir = -1;
  private chase = false;

  constructor(scene: GameScene, x: number, y: number, chase = false) {
    // The 48px guard frame is taller than a tile: lift it so the body's
    // bottom starts on the floor line instead of inside it.
    super(scene, x, y - 8, TEX.walker, 0);
    this.body.setSize(24, 26);
    this.body.setOffset(12, 21);
    this.speed = chase ? 78 : 62;
    this.chase = chase;
    this.play('walker-walk');
    scene.groups.enemies.add(this);
  }

  protected tick(_time: number, _delta: number): void {
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    const scene = this.scene as GameScene;
    const level = scene.level;
    const player = scene.player;

    if (this.chase && player && !player.dead && Math.abs(player.y - this.y) < 48) {
      const dx = player.x - this.x;
      if (Math.abs(dx) > 12 && Math.abs(dx) < 180) {
        const wantDir = dx >= 0 ? 1 : -1;
        const wantAheadX = this.x + wantDir * (this.body.halfWidth + 4);
        if (!level || level.isFloorAt(wantAheadX, this.body.bottom + 4)) {
          this.dir = wantDir;
        }
      }
    }

    // Look one body-width ahead, at foot level. No floor there? Turn around.
    if (level) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      const footY = this.body.bottom + 4;
      if (!level.isFloorAt(aheadX, footY)) this.dir *= -1;
    }

    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir < 0);
  }
}
