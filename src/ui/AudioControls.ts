import Phaser from 'phaser';
import { GAME } from '@/config/game';
import { getAudioSettings, setMusicMuted, setMusicVolume } from '@/systems/MenuAudio';

export class AudioControls {
  private readonly muteButton: Phaser.GameObjects.Rectangle;
  private readonly muteLabel: Phaser.GameObjects.Text;
  private readonly volumeLabel: Phaser.GameObjects.Text;
  private readonly trackFill: Phaser.GameObjects.Rectangle;
  private readonly knob: Phaser.GameObjects.Arc;
  private dragging = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    const panel = scene.add
      .rectangle(0, 0, 244, 60, 0x2a1810, 0.94)
      .setStrokeStyle(2, 0xf4c94f, 0.75);

    this.muteButton = scene.add
      .rectangle(-67, 0, 108, 38, 0x7a2130, 1)
      .setStrokeStyle(2, 0xf4c94f, 0.9)
      .setInteractive({ useHandCursor: true });
    this.muteLabel = scene.add
      .text(-67, 0, '', { fontFamily: GAME.MONO, fontSize: '10px', fontStyle: 'bold', color: '#fff3dc' })
      .setOrigin(0.5);
    this.muteButton.on('pointerover', () => this.muteButton.setFillStyle(0x9c3a3a));
    this.muteButton.on('pointerout', () => this.update());
    this.muteButton.on('pointerdown', () => {
      setMusicMuted(!getAudioSettings().muted);
      this.update();
    });

    this.volumeLabel = scene.add
      .text(49, -12, '', { fontFamily: GAME.MONO, fontSize: '10px', fontStyle: 'bold', color: '#f6e9cf' })
      .setOrigin(0.5);

    const track = scene.add
      .rectangle(5, 11, 88, 8, 0x6b5d4d, 1)
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true });
    this.trackFill = scene.add.rectangle(5, 11, 88, 8, 0xf4c94f, 1).setOrigin(0, 0.5);
    this.knob = scene.add.circle(0, 11, 8, 0xffd166).setStrokeStyle(2, 0x5c1a26, 1);
    this.knob.setInteractive({ useHandCursor: true });
    track.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.setFromPointer(pointer, x));
    this.knob.on('pointerdown', () => {
      this.dragging = true;
    });
    scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.dragging && pointer.isDown) this.setFromPointer(pointer, x);
    });
    scene.input.on('pointerup', () => {
      this.dragging = false;
    });
    scene.input.on('pointerupoutside', () => {
      this.dragging = false;
    });

    const container = scene.add
      .container(x, y, [
        panel,
        this.muteButton,
        this.muteLabel,
        this.volumeLabel,
        track,
        this.trackFill,
        this.knob,
      ])
      .setScrollFactor(0)
      .setDepth(250);
    container.setSize(244, 60);
    this.update();
  }

  private setFromPointer(pointer: Phaser.Input.Pointer, centerX: number): void {
    const localX = Phaser.Math.Clamp(pointer.x - centerX, 5, 93);
    setMusicVolume((localX - 5) / 88);
    this.update();
  }

  private update(): void {
    const { muted, volume } = getAudioSettings();
    this.muteLabel.setText(muted ? 'SOUND OFF' : 'SOUND ON');
    this.muteButton.setFillStyle(muted ? 0x514139 : 0x7a2130);
    this.volumeLabel.setText(`VOLUME  ${Math.round(volume * 100)}%`);
    this.trackFill.width = volume * 88;
    this.knob.x = 5 + volume * 88;
  }
}

/** Compact in-game mute toggle: a speaker glyph that never covers the play area. */
export class MuteIcon {
  private readonly label: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.label = scene.add
      .text(x, y, '', { fontFamily: GAME.FONT, fontSize: '16px', color: '#f4c94f', padding: { x: 4, y: 2 } })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(250)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        setMusicMuted(!getAudioSettings().muted);
        this.update();
      });
    scene.input.keyboard?.on('keydown-M', () => {
      setMusicMuted(!getAudioSettings().muted);
      this.update();
    });
    this.update();
  }

  private update(): void {
    this.label.setText(getAudioSettings().muted ? '🔇' : '🔊');
  }
}
