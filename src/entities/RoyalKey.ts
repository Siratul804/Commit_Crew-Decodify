import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** The mandatory Royal Key hidden in the haunted palace (Level 1-4). */
export class RoyalKey extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;
  collected = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.key);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.items);
    scene.groups.pickups.add(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);

    const glow = scene.add
      .image(x, y, TEX.particle)
      .setTint(0xf4c94f)
      .setAlpha(0.4)
      .setScale(4.5)
      .setDepth(DEPTH.items - 1);
    scene.tweens.add({ targets: glow, scale: 6, alpha: 0.16, duration: 700, yoyo: true, repeat: -1 });
    scene.tweens.add({
      targets: this,
      y: y - 7,
      angle: { from: -5, to: 5 },
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.once('destroy', () => glow.destroy());
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      y: this.y - 44,
      scale: 2,
      alpha: 0,
      duration: 360,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
