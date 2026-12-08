import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** A small banner. Touch it and a death respawns you here instead of the start. */
export class Checkpoint extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;
  active_ = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y + GAME.TILE_SIZE / 2, TEX.goal);
    this.setOrigin(0.5, 1).setScale(0.55).setTint(0x8a7a66).setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    scene.groups.checkpoints.add(this);
  }

  activate(silent = false): void {
    if (this.active_) return;
    this.active_ = true;
    this.clearTint();
    if (silent) return;
    this.scene.tweens.add({ targets: this, scaleX: 0.75, scaleY: 0.7, duration: 140, yoyo: true });
  }
}
