import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { MuteIcon } from '@/ui/AudioControls';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private toastTimer?: Phaser.Time.TimerEvent;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 36, 0x5c1a26, 0.88)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);
    this.add
      .rectangle(0, 36, GAME.WIDTH, 2, 0xf4c94f, 1)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(24, 18, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(40, 18, '', { fontFamily: GAME.FONT, fontSize: '16px', color: '#f4c94f' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(120, 18, '', { fontFamily: GAME.MONO, fontSize: '13px', color: '#fff3dc' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH / 2, 18, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#fff3dc',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.livesText = this.add
      .text(GAME.WIDTH - 52, 18, '', { fontFamily: GAME.FONT, fontSize: '17px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    new MuteIcon(this, GAME.WIDTH - 128, 18);
    const face = this.add.image(GAME.WIDTH - 160, 18, 'advisor').setDepth(DEPTH.hud);
    face.setCrop(40, 20, 220, 200).setOrigin(150 / 291, 120 / 503).setScale(30 / 200).setInteractive({ useHandCursor: true });
    face.on('pointerdown', () => bus.emit('advisor:open', {}));
    if (gameState.levelDeaths >= 2) {
      this.add
        .text(GAME.WIDTH - 12, 74, 'পণ্ডিতমশাই সাহায্য করতে চান (H)', {
          fontFamily: '"Noto Sans Bengali", ' + GAME.FONT,
          fontSize: '13px',
          color: '#f4c94f',
          backgroundColor: '#2a1020cc',
          padding: { x: 8, y: 4, top: 6 } as Phaser.Types.GameObjects.Text.TextPadding,
        })
        .setOrigin(1, 0)
        .setDepth(DEPTH.hud);
    }

    this.add
      .text(GAME.WIDTH - 20, 18, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color: '#f4c94f',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.toast = this.add
      // Top strip, under the HUD bar: never covers the ground Gopal plays on.
      .text(GAME.WIDTH / 2, 44, '', {
        fontFamily: '"Noto Sans Bengali", ' + GAME.FONT,
        fontSize: '14px',
        color: '#fff3dc',
        backgroundColor: '#3a1620b3',
        padding: { x: 10, y: 4, top: 6 } as Phaser.Types.GameObjects.Text.TextPadding,
        align: 'center',
        wordWrap: { width: 460 },
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    if (level?.objective) {
      const goal = level.objective;
      const pill = this.add
        .text(12, 44, `◆ ${goal.text}`, {
          fontFamily: GAME.FONT,
          fontSize: '13px',
          color: '#f4c94f',
          backgroundColor: '#5c1a26dd',
          padding: { x: 10, y: 4 },
        })
        .setOrigin(0, 0)
        .setDepth(DEPTH.hud);
      if (gameState.levelAttempts > 0 && gameState.checkpoint?.objectiveDone) {
        pill.setText(`✔ ${goal.doneText}`).setColor('#7ef28f');
      }
      this.unsubscribers.push(
        bus.on('objective:changed', ({ done }) => {
          pill.setText(done ? `✔ ${goal.doneText}` : `◆ ${goal.text}`);
          pill.setColor(done ? '#7ef28f' : '#f4c94f');
        }),
      );
    }

    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('toast', ({ text }) => this.showToast(text)),
    );

    // Intro dialogue only on first entry, not after every death/restart.
    const opening = gameState.levelAttempts === 0 ? [...(level?.intro ?? [])] : [];
    if (level?.hint) opening.push(level.hint);
    opening.forEach((line, index) => {
      this.time.delayedCall(400 + index * 2700, () => this.showToast(line, 2100));
    });

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private showToast(text: string, holdMs = 4200): void {
    this.tweens.killTweensOf(this.toast);
    this.toastTimer?.remove(false);
    this.toastTimer = undefined;

    if (!text) {
      this.toast.setText('').setAlpha(0);
      return;
    }

    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.toastTimer = this.time.delayedCall(holdMs, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
