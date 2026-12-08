import { TEX } from '@/core/textures';
import { Hilsa } from '@/entities/Hilsa';
import type { GameScene } from '@/scenes/GameScene';

/** The royal key: same objective-pickup behaviour as the Hilsa, different art. */
export class RoyalKey extends Hilsa {
  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.key);
  }
}
