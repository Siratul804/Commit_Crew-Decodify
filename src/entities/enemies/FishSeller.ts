import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * An angry fish seller: patrols a stretch of market floor, turns at ledges
 * and walls, hurts on touch, and can be stomped like any other Enemy.
 */
export class FishSeller extends Enemy {
  taunt = "Oi! Don't touch my fish!";
  private dir = -1;

  constructor(scene: GameScene, x: number, y: number) {
    // 48px frame is taller than a tile: lift it so the feet meet the floor.
    super(scene, x, y - 8, TEX.seller, 0);
    this.body.setSize(22, 34);
    this.body.setOffset(13, 13);
    this.speed = 48;
    this.points = 150;
    scene.groups.enemies.add(this);

    // A single illustration, not an animation: a small waddle sells the walk.
    scene.tweens.add({
      targets: this,
      angle: { from: -3, to: 3 },
      duration: 260,
      yoyo: true,
      repeat: -1,
    });
  }

  protected tick(): void {
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    const level = (this.scene as GameScene).level;
    if (level) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      if (!level.isSolidAt(aheadX, this.body.bottom + 4)) this.dir *= -1;
    }

    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir > 0);
  }
}
