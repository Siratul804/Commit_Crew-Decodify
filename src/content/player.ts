import { DoubleJumpPlayer } from '@/entities/DoubleJumpPlayer';
import { Player } from '@/entities/Player';
import type { GameScene } from '@/scenes/GameScene';

/**
 * ┌──────────────────────────────────────────────────────────────────┐
 * │  YOUR CHARACTER LIVES HERE                                       │
 * └──────────────────────────────────────────────────────────────────┘
 *
 * The hero sheet is 8 frames of 32×32 in this order:
 *
 *   0 idle | 1 2 3 4 run | 5 jump | 6 fall | 7 hurt
 *
 * To use your own art:
 *   1. draw/save a PNG with that exact layout (256×32)
 *   2. load it in PreloadScene:  this.load.spritesheet('my-hero', 'assets/hero.png', { frameWidth: 32, frameHeight: 32 })
 *   3. set `texture: 'my-hero'` below
 *
 * To change abilities, subclass Player and return it from `createPlayer`.
 * docs/EXTENDING.md walks through both.
 */
export interface PlayerSpec {
  texture: string;
  body: { width: number; height: number; offsetX: number; offsetY: number };
  anims: {
    idle: number[];
    run: number[];
    jump: number[];
    fall: number[];
    hurt: number[];
  };
  runFrameRate: number;
}

export const PLAYER_SPEC: PlayerSpec = {
  // TODO(workshop): change this to your own spritesheet key (challenge 4).
  // public/assets/gopal.png: 16 frames of 48×48 — idle 0-3, run 4-7,
  // jump 8-12, fall 13-14, hurt 15. Body size matches the original 32px hero
  // so collisions and level fit are unchanged; it sits at the sprite's feet.
  texture: 'hero',
  body: { width: 16, height: 24, offsetX: 16, offsetY: 23 },
  anims: {
    idle: [0, 1, 2, 3],
    run: [4, 5, 6, 7],
    jump: [9],
    fall: [13, 14],
    hurt: [15],
  },
  runFrameRate: 10,
};

/** Swap this for your own subclass to change how the hero moves. */
export function createPlayer(scene: GameScene, x: number, y: number): Player {
  return new DoubleJumpPlayer(scene, x, y, PLAYER_SPEC);
}
