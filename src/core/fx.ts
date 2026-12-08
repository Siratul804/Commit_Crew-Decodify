import Phaser from 'phaser';
import { DEPTH } from '@/config/game';

/** A small puff of dust at (x, y): a few soft circles that drift out and fade. */
export function dustPuff(scene: Phaser.Scene, x: number, y: number, count = 6): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.PI * (i / (count - 1));
    const puff = scene.add
      .circle(x, y, 3 + Math.random() * 2, 0xf6e9cf, 0.75)
      .setDepth(DEPTH.items);
    scene.tweens.add({
      targets: puff,
      x: x + Math.cos(angle) * 18,
      y: y + 4 - Math.sin(angle) * 6,
      scale: 1.8,
      alpha: 0,
      duration: 320,
      ease: 'Quad.easeOut',
      onComplete: () => puff.destroy(),
    });
  }
}

/** Score text that floats up and fades, e.g. "+100" over a stomped guard. */
export function floatText(scene: Phaser.Scene, x: number, y: number, text: string, color = '#f4c94f'): void {
  const label = scene.add
    .text(x, y, text, {
      fontFamily: 'monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color,
      stroke: '#3a1620',
      strokeThickness: 4,
    })
    .setOrigin(0.5)
    .setDepth(DEPTH.items + 5);
  scene.tweens.add({
    targets: label,
    y: y - 36,
    alpha: 0,
    duration: 700,
    ease: 'Cubic.easeOut',
    onComplete: () => label.destroy(),
  });
}
