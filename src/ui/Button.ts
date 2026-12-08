import Phaser from 'phaser';
import { GAME } from '@/config/game';

export interface ButtonOptions {
  width?: number;
  height?: number;
  fontSize?: string;
  primary?: boolean;
  onClick: () => void;
}

/**
 * A small labelled button used by the menus. Box + text in a container, with
 * hover/press feedback. Nothing fancy — easy to restyle.
 */
export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Rectangle;
  private labelText: Phaser.GameObjects.Text;
  private normal: number;
  private hover: number;

  constructor(scene: Phaser.Scene, x: number, y: number, label: string, options: ButtonOptions) {
    super(scene, x, y);

    const width = options.width ?? 240;
    const height = options.height ?? 46;
    this.normal = options.primary ? 0xd4a537 : 0x7a2130;
    this.hover = options.primary ? 0xf0c15c : 0x9c3a3a;

    this.bg = scene.add.rectangle(0, 0, width, height, this.normal, 1).setOrigin(0.5);
    this.bg.setStrokeStyle(3, 0xf4c94f, 1);

    this.labelText = scene.add
      .text(0, 0, label, {
        fontFamily: GAME.FONT,
        fontSize: options.fontSize ?? '18px',
        fontStyle: 'bold',
        color: options.primary ? '#3a1620' : '#fff3dc',
      })
      .setOrigin(0.5);

    this.add([this.bg, this.labelText]);
    this.setSize(width, height);
    this.setInteractive({ useHandCursor: true });

    this.on('pointerover', () => this.bg.setFillStyle(this.hover));
    this.on('pointerout', () => this.bg.setFillStyle(this.normal));
    this.on('pointerdown', () => {
      this.bg.setFillStyle(this.normal);
      options.onClick();
    });

    scene.add.existing(this);
  }

  setSelected(selected: boolean): void {
    this.bg.setFillStyle(selected ? this.hover : this.normal);
    this.bg.setStrokeStyle(selected ? 4 : 3, 0xf4c94f, selected ? 1 : 0.85);
  }
}
