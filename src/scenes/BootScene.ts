import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { TEX, createGameTextures } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { save } from '@/systems/SaveManager';
import { LEVEL_MUSIC_KEY, MENU_MUSIC_KEY, startMenuMusic } from '@/systems/MenuAudio';
import { AudioControls } from '@/ui/AudioControls';
import { Button } from '@/ui/Button';

const HOME_MUSIC_URL = new URL('../../audio/home page.mp3', import.meta.url).href;
const LEVEL_MUSIC_URL = new URL('../../audio/for all levels.mp3', import.meta.url).href;

/**
 * Boot: build the generated art and restore tuning, then move on.
 * Nothing is drawn here — this scene exists so the rest of the game can assume
 * textures already exist. Animations are registered at the end of preload, so
 * custom spritesheets have loaded by then.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

/**
 * Preload: the place to load external files.
 *
 * The starter has none, so this scene is instant. It is still here because
 * every workshop participant eventually adds a sprite, and this is where it
 * goes. See docs/CHARACTERS.md for the full draw → export → load walkthrough.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    const cx = GAME.WIDTH / 2;
    const cy = GAME.HEIGHT / 2;
    this.add.text(cx, cy - 40, 'DECODIFY', { fontFamily: GAME.FONT, fontSize: '32px', color: '#f4c94f' }).setOrigin(0.5);
    this.add.rectangle(cx, cy + 10, 404, 22).setStrokeStyle(2, 0xf4c94f, 1);
    const bar = this.add.rectangle(cx - 200, cy + 10, 0, 16, 0xf4c94f, 1).setOrigin(0, 0.5);
    const pct = this.add.text(cx, cy + 40, '0%', { fontFamily: GAME.MONO, fontSize: '13px', color: '#fff3dc' }).setOrigin(0.5);
    this.load.on('progress', (value: number) => {
      bar.width = 400 * value;
      pct.setText(`Loading the royal court… ${Math.round(value * 100)}%`);
    });
    this.load.audio(MENU_MUSIC_KEY, HOME_MUSIC_URL);
    this.load.audio(LEVEL_MUSIC_KEY, LEVEL_MUSIC_URL);
    // Cast and coin, cut from the team's reference sheet. 48×48 frames.
    this.load.spritesheet(TEX.hero, 'assets/gopal.png', { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet(TEX.walker, 'assets/guard.png', { frameWidth: 48, frameHeight: 48 });
    this.load.image(TEX.raja, 'assets/raja.png');
    this.load.image(TEX.montri, 'assets/montri.png');
    this.load.image(TEX.seller, 'assets/seller.png');
    this.load.image('advisor', 'assets/advisor.png');
    this.load.image(TEX.coin, 'assets/coin.png');
    this.load.image('bg-court', 'assets/backgrounds/court.png');
    this.load.image('bg-market', 'assets/backgrounds/market.png');
    this.load.image('bg-haunted', 'assets/backgrounds/haunted.png');
    this.load.image('bg-throne', 'assets/backgrounds/throne.png');

    // Ready-made examples live in public/assets/demo-*.png. Uncomment to try
    // them before drawing your own (see docs/CHARACTERS.md).
    // this.load.spritesheet('demo-hero', 'assets/demo-hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    // this.load.image('demo-npc', 'assets/demo-npc.png');
    // this.load.spritesheet('demo-enemy', 'assets/demo-enemy.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // Your hero: an 8-frame strip, 32×32 per frame (256×32 total).
    // this.load.spritesheet('my-hero', 'assets/hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // NPC or single sprite: a 32×32 PNG with a transparent background.
    // this.load.image('npc-smith', 'assets/npc-smith.png');
    //
    // Then point `PLAYER_SPEC.texture` (src/content/player.ts) or the level
    // object's `"texture"` at the new key.
  }

  create(): void {
    // Animations are registered *after* preload, so a custom hero sheet is
    // guaranteed to exist when the animation frames are resolved.
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

const FOOTER_DEFAULT = 'Decodify   ·   R resets saved progress';

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;
  private settingsPanel?: Phaser.GameObjects.Container;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    this.resetArmed = false;
    startMenuMusic(this);
    new AudioControls(this, GAME.WIDTH - 120, 34);
    const theme = resolveTheme('meadow');
    createBackground(this, theme, GAME.WIDTH, '1-1');
    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x2a0d14, 0.35).setOrigin(0).setDepth(DEPTH.hills + 1);

    const centerX = GAME.WIDTH / 2;

    this.add
      .text(centerX, 86, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '64px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#5c1a26',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#00000055', 12);

    this.add
      .text(centerX, 142, "Gopal Bhar: The Royal Trouble", {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#f4c94f',
        stroke: '#5c1a26',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const hero = this.add.sprite(centerX, 228, PLAYER_SPEC.texture, 0).setScale(2);
    hero.play('player-run');
    this.tweens.add({
      targets: hero,
      y: 218,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    new Button(this, centerX, 328, 'Play', { primary: true, onClick: () => this.play() });
    new Button(this, centerX, 384, 'Levels', { onClick: () => this.play() });
    new Button(this, centerX, 440, 'Settings', { onClick: () => this.openSettings() });

    this.add
      .text(
        centerX,
        486,
        'A / D or ← →  move     SPACE  jump (x2 in air)     H  advisor     ESC  pause',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#f6e9cf',
        },
      )
      .setOrigin(0.5);

    this.footer = this.add
      .text(centerX, GAME.HEIGHT - 20, FOOTER_DEFAULT, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#e6d3b3',
      })
      .setOrigin(0.5);

    this.buildSettingsPanel(centerX);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (!this.settingsPanel?.visible) this.play();
    });
    this.input.keyboard?.on('keydown-SPACE', () => {
      if (!this.settingsPanel?.visible) this.play();
    });
    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.settingsPanel?.visible) this.settingsPanel.setVisible(false);
    });
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
  }

  private play(): void {
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private buildSettingsPanel(centerX: number): void {
    const width = 420;
    const height = 244;
    const bg = this.add
      .rectangle(0, 0, width, height, 0x2a1810, 0.97)
      .setStrokeStyle(2, 0xf4c94f, 0.6);

    const title = this.add
      .text(0, -height / 2 + 30, 'Settings', {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#f4c94f',
      })
      .setOrigin(0.5);

    const closeBg = this.add
      .circle(width / 2 - 24, -height / 2 + 24, 14, 0x7a2130, 1)
      .setStrokeStyle(1.5, 0xf4c94f, 0.9)
      .setInteractive({ useHandCursor: true });

    const closeIcon = this.add
      .text(width / 2 - 24, -height / 2 + 24, '✕', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fff3dc',
      })
      .setOrigin(0.5);

    closeBg.on('pointerover', () => {
      closeBg.setFillStyle(0x9c3a3a, 1);
      closeIcon.setColor('#f4c94f');
    });
    closeBg.on('pointerout', () => {
      closeBg.setFillStyle(0x7a2130, 1);
      closeIcon.setColor('#fff3dc');
    });
    closeBg.on('pointerdown', () => this.settingsPanel?.setVisible(false));

    const body = this.add
      .text(
        0,
        -42,
        [
          'Move        A / D or ← →',
          'Jump        Space / W / Z / ↑',
          'Double jump press jump again in the air',
          'Advisor     H        Mute   M',
          'Pause       Esc or P   Restart  R',
          'Press ✕ or ESC to close.',
        ].join('\n'),
        {
          fontFamily: GAME.MONO,
          fontSize: '13px',
          color: '#f6e9cf',
          align: 'center',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5, 0);

    this.settingsPanel = this.add
      .container(centerX, GAME.HEIGHT / 2, [bg, title, closeBg, closeIcon, body])
      .setDepth(DEPTH.overlay)
      .setVisible(false);
  }

  private openSettings(): void {
    this.settingsPanel?.setVisible(true);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor('#ffb4b4');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer.setText(FOOTER_DEFAULT).setColor('#e6d3b3');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Progress erased.').setColor('#b7f0c8');
  }
}
