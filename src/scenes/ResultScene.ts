import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { PLAYER_SPEC } from '@/content/player';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { RunResult } from '@/types';

const RESULT_TEX = {
  bannerCrown: 'result-banner-crown',
  cardCrown: 'result-card-crown',
  statCrown: 'result-stat-crown',
  scroll: 'result-scroll',
  lantern: 'result-lantern',
  star: 'result-star',
  heart: 'result-heart',
} as const;

type Ctx = CanvasRenderingContext2D;

function makeIcon(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, width, height);
  if (!tex) return;
  const ctx = tex.getContext();
  draw(ctx);
  tex.refresh();
}

function drawCrown(ctx: Ctx, w: number, h: number): void {
  const sx = w / 32;
  const sy = h / 24;
  ctx.save();
  ctx.scale(sx, sy);
  ctx.fillStyle = '#5c1a26';
  ctx.fillRect(3, 17, 26, 5);
  ctx.fillStyle = '#f4c94f';
  ctx.beginPath();
  ctx.moveTo(3, 17);
  ctx.lineTo(2, 6);
  ctx.lineTo(10, 12);
  ctx.lineTo(16, 3);
  ctx.lineTo(22, 12);
  ctx.lineTo(30, 6);
  ctx.lineTo(29, 17);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a4a12';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#d4a537';
  ctx.fillRect(4, 16, 24, 4);
  ctx.fillStyle = '#b91c3b';
  ctx.fillRect(14, 10, 4, 4);
  ctx.fillStyle = '#28d7d1';
  ctx.fillRect(7, 13, 3, 3);
  ctx.fillRect(22, 13, 3, 3);
  ctx.fillStyle = '#fff3dc';
  ctx.fillRect(15, 2, 2, 2);
  ctx.restore();
}

function ensureResultIcons(scene: Phaser.Scene): void {
  makeIcon(scene, RESULT_TEX.bannerCrown, 48, 36, (ctx) => drawCrown(ctx, 48, 36));
  makeIcon(scene, RESULT_TEX.cardCrown, 72, 54, (ctx) => drawCrown(ctx, 72, 54));
  makeIcon(scene, RESULT_TEX.statCrown, 22, 16, (ctx) => drawCrown(ctx, 22, 16));

  makeIcon(scene, RESULT_TEX.scroll, 64, 64, (ctx) => {
    ctx.fillStyle = '#d4a537';
    ctx.fillRect(8, 10, 48, 10);
    ctx.fillRect(8, 44, 48, 10);
    ctx.strokeStyle = '#8a4a12';
    ctx.lineWidth = 2;
    ctx.strokeRect(9, 11, 46, 8);
    ctx.strokeRect(9, 45, 46, 8);
    ctx.fillStyle = '#f6e9cf';
    ctx.fillRect(12, 18, 40, 28);
    ctx.strokeStyle = '#8a4a2e';
    ctx.strokeRect(13, 19, 38, 26);
    ctx.fillStyle = '#7a2130';
    ctx.fillRect(20, 26, 24, 4);
    ctx.fillRect(20, 34, 18, 4);
    ctx.fillStyle = '#b91c3b';
    ctx.beginPath();
    ctx.arc(43, 38, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  makeIcon(scene, RESULT_TEX.lantern, 64, 64, (ctx) => {
    ctx.strokeStyle = '#8a4a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(32, 14, 7, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#5c1a26';
    ctx.fillRect(18, 16, 28, 7);
    ctx.fillRect(18, 50, 28, 7);
    ctx.fillStyle = '#f4c94f';
    ctx.fillRect(20, 23, 24, 27);
    ctx.fillStyle = '#fff8dc';
    ctx.fillRect(26, 27, 12, 19);
    ctx.strokeStyle = '#8a4a2e';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 23, 24, 27);
  });

  makeIcon(scene, RESULT_TEX.star, 22, 22, (ctx) => {
    ctx.fillStyle = '#f4c94f';
    ctx.strokeStyle = '#9c6316';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 9.5 : 4.2;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = 11 + Math.cos(a) * r;
      const py = 11 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeIcon(scene, RESULT_TEX.heart, 22, 22, (ctx) => {
    ctx.fillStyle = '#d9384a';
    ctx.strokeStyle = '#6d1222';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(11, 18);
    ctx.bezierCurveTo(3, 13, 2, 6, 6.5, 4.5);
    ctx.bezierCurveTo(9, 3.8, 11, 6, 11, 7.5);
    ctx.bezierCurveTo(11, 6, 13, 3.8, 15.5, 4.5);
    ctx.bezierCurveTo(20, 6, 19, 13, 11, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff9aa6';
    ctx.fillRect(5, 6, 3, 2);
  });
}

function collectibleForLevel(levelId: string): { key: string; scale: number } {
  switch (levelId) {
    case '1-2':
      return { key: RESULT_TEX.scroll, scale: 1 };
    case '1-3':
      return { key: TEX.hilsa, scale: 2 };
    case '1-4':
      return { key: RESULT_TEX.lantern, scale: 1 };
    case '1-5':
      return { key: RESULT_TEX.cardCrown, scale: 1 };
    default:
      return { key: TEX.coin, scale: 3 };
  }
}

/** End-of-level / game-over screen in ornate Bengali royal style. */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    ensureResultIcons(this);

    const complete = data.outcome === 'complete';
    const level = getLevel(data.levelId);
    const next = nextLevel(data.levelId);
    const best = save.bestFor(data.levelId);
    const finale = complete && !next;
    const theme = resolveTheme(level?.theme);

    // Keep the exact background assigned to this level.
    createBackground(this, theme, GAME.WIDTH, data.levelId);
    this.centerBackdrop();

    // Subtle atmospheric overlay: warm gold-maroon on victory, darker mood on game over.
    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? 0x260d15 : 0x11070d, complete ? 0.46 : 0.68)
      .setOrigin(0)
      .setDepth(DEPTH.clouds + 1);

    this.drawCurtainAccents(complete);
    this.drawTitleBanner(complete, level?.name ?? data.levelId);

    if (complete) {
      this.drawCompletePanel(data, best, finale);
      this.spawnCelebrationCharacters();
      this.spawnCelebrationParticles();

      new Button(this, 348, 434, 'Retry This Level', {
        width: 208,
        height: 44,
        fontSize: '15px',
        onClick: () => this.retry(),
      });

      new Button(
        this,
        594,
        434,
        next ? `Next: ${next.name}` : 'Game Complete!',
        {
          width: 256,
          height: 44,
          fontSize: '15px',
          primary: true,
          onClick: () => (next ? this.startNext(next.id) : this.toSelect()),
        },
      );
    } else {
      this.drawGameOverPanel(data, best);
      this.spawnDefeatedCharacters();

      new Button(this, GAME.WIDTH / 2, 410, 'Try Again', {
        width: 256,
        height: 42,
        fontSize: '16px',
        primary: true,
        onClick: () => this.retry(),
      });

      new Button(this, GAME.WIDTH / 2, 464, 'Level Select', {
        width: 256,
        height: 42,
        fontSize: '16px',
        onClick: () => this.toSelect(),
      });
    }

    this.drawControlsFooter(complete && Boolean(next));

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (complete && next) this.startNext(next.id);
      else this.toSelect();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.toSelect());
    this.input.keyboard?.on('keydown-R', () => this.retry());
  }

  /** Center wide backdrops horizontally so the throne / court sits behind the panel. */
  private centerBackdrop(): void {
    for (const child of this.children.list) {
      if (child instanceof Phaser.GameObjects.Image && child.depth === DEPTH.hills) {
        if (child.displayWidth > GAME.WIDTH) {
          child.x = (GAME.WIDTH - child.displayWidth) / 2;
        }
      }
    }
  }

  private drawCurtainAccents(complete: boolean): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 3);
    const drapeColor = complete ? 0x7a2130 : 0x4b141e;
    const trimColor = complete ? 0xf4c94f : 0xb8862d;

    g.fillStyle(drapeColor, 0.92);
    g.fillTriangle(0, 0, 170, 0, 0, 110);
    g.fillTriangle(GAME.WIDTH, 0, GAME.WIDTH - 170, 0, GAME.WIDTH, 110);

    g.lineStyle(3, trimColor, 0.95);
    g.lineBetween(170, 0, 0, 110);
    g.lineBetween(GAME.WIDTH - 170, 0, GAME.WIDTH, 110);
  }

  private drawTitleBanner(complete: boolean, levelName: string): void {
    const cx = GAME.WIDTH / 2;
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);

    const bw = 448;
    const bh = 66;
    const bx = cx - bw / 2;
    const by = 52;

    g.fillStyle(0x2a0b12, 0.75);
    g.fillRoundedRect(bx - 3, by + 5, bw + 6, bh, 18);

    g.fillStyle(complete ? 0x7a2130 : 0x5c1a26, 1);
    g.fillRoundedRect(bx, by, bw, bh, 16);

    g.lineStyle(3, 0xf4c94f, 1);
    g.strokeRoundedRect(bx, by, bw, bh, 16);
    g.lineStyle(1.5, 0xfff3dc, 0.35);
    g.strokeRoundedRect(bx + 5, by + 5, bw - 10, bh - 10, 12);

    g.fillStyle(0xf4c94f, 1);
    g.fillCircle(bx + 28, by + bh / 2, 4);
    g.fillCircle(bx + bw - 28, by + bh / 2, 4);

    this.add
      .image(cx, 39, RESULT_TEX.bannerCrown)
      .setScale(1)
      .setDepth(DEPTH.overlay);

    this.add
      .text(cx, by + bh / 2, complete ? 'LEVEL COMPLETE!' : 'GAME OVER', {
        fontFamily: GAME.FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: complete ? '#fff3dc' : '#ffd8d0',
        stroke: '#3a0e16',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const rw = 310;
    const rh = 30;
    const rx = cx - rw / 2;
    const ry = 126;

    g.fillStyle(0xc89b4b, 1);
    g.fillTriangle(rx - 14, ry + 4, rx, ry + 4, rx, ry + rh - 2);
    g.fillTriangle(rx + rw + 14, ry + 4, rx + rw, ry + 4, rx + rw, ry + rh - 2);

    g.fillStyle(0xf6e9cf, 1);
    g.fillRoundedRect(rx, ry, rw, rh, 6);
    g.lineStyle(2, 0x9c6316, 1);
    g.strokeRoundedRect(rx, ry, rw, rh, 6);

    this.add
      .text(cx, ry + rh / 2, levelName, {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#4b2416',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);
  }

  private drawParchmentPanel(x: number, y: number, w: number, h: number): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 2);
    const left = x - w / 2;
    const top = y - h / 2;

    g.fillStyle(0x1f0a10, 0.55);
    g.fillRoundedRect(left + 4, top + 6, w, h, 14);

    g.fillStyle(0xf6e9cf, 0.98);
    g.fillRoundedRect(left, top, w, h, 12);

    g.lineStyle(4, 0xd4a537, 1);
    g.strokeRoundedRect(left, top, w, h, 12);

    g.lineStyle(1.5, 0x9c6316, 0.7);
    g.strokeRoundedRect(left + 7, top + 7, w - 14, h - 14, 8);

    g.fillStyle(0x9c6316, 0.85);
    for (const [sx, sy] of [
      [left + 13, top + 13],
      [left + w - 13, top + 13],
      [left + 13, top + h - 13],
      [left + w - 13, top + h - 13],
    ]) {
      g.fillCircle(sx, sy, 2.5);
    }
  }

  private drawCompletePanel(
    data: RunResult,
    best: { coins: number; score: number } | undefined,
    finale: boolean,
  ): void {
    const panelY = 276;
    const panelW = 486;
    const panelH = 218;
    this.drawParchmentPanel(GAME.WIDTH / 2, panelY, panelW, panelH);

    const iconX = 276;
    const labelX = 298;
    const valueX = 526;
    const rows: Array<{ y: number; icon: string; label: string; value: string }> = [
      { y: 198, icon: TEX.coin, label: 'Coins Collected', value: `${data.coins}` },
      { y: 230, icon: RESULT_TEX.star, label: 'Score', value: `${data.score}` },
      { y: 262, icon: RESULT_TEX.heart, label: 'Lives Remaining', value: `${data.lives}` },
    ];

    for (const row of rows) {
      this.add.image(iconX, row.y, row.icon).setScale(1).setDepth(DEPTH.overlay);
      this.add
        .text(labelX, row.y, row.label, {
          fontFamily: GAME.FONT,
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#4b2416',
        })
        .setOrigin(0, 0.5)
        .setDepth(DEPTH.overlay);
      this.add
        .text(valueX, row.y, row.value, {
          fontFamily: GAME.MONO,
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#7a2130',
        })
        .setOrigin(1, 0.5)
        .setDepth(DEPTH.overlay);
    }

    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.lineStyle(1.5, 0xc8a978, 0.9);
    g.lineBetween(262, 282, 534, 282);

    this.add.image(iconX, 300, RESULT_TEX.statCrown).setScale(1).setDepth(DEPTH.overlay);
    const bestLabel = !data.newRecord && best
      ? `Best: ${best.coins} coins · ${best.score} pts`
      : 'New Royal Record!';
    this.add
      .text(labelX, 300, bestLabel, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#6b3e1d',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.overlay);

    const cardX = 626;
    const cardY = 246;
    const cardW = 128;
    const cardH = 112;

    g.fillStyle(0xfff7e6, 1);
    g.fillRoundedRect(cardX - cardW / 2, cardY - cardH / 2, cardW, cardH, 10);
    g.lineStyle(2.5, 0xd4a537, 1);
    g.strokeRoundedRect(cardX - cardW / 2, cardY - cardH / 2, cardW, cardH, 10);

    const item = collectibleForLevel(data.levelId);
    this.add
      .image(cardX, cardY, item.key)
      .setScale(item.scale)
      .setDepth(DEPTH.overlay);

    const sealX = cardX + cardW / 2 - 12;
    const sealY = cardY + cardH / 2 - 12;
    g.fillStyle(0xb91c3b, 1);
    g.fillCircle(sealX, sealY, 12);
    g.lineStyle(2, 0xf4c94f, 1);
    g.strokeCircle(sealX, sealY, 12);
    this.add
      .text(sealX, sealY, '✓', {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fff3dc',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    if (finale) {
      g.fillStyle(0x5c1a26, 0.94);
      g.fillRoundedRect(256, 322, 448, 46, 8);
      g.lineStyle(1.5, 0xf4c94f, 0.9);
      g.strokeRoundedRect(256, 322, 448, 46, 8);

      this.add
        .text(
          GAME.WIDTH / 2,
          345,
          'Raja: "So Montri was behind everything!"  ·  Montri: "I... I can explain!"\nGopal: "Another royal problem solved!" — Congratulations on finishing Decodify!',
          {
            fontFamily: GAME.FONT,
            fontSize: '11px',
            color: '#fff3dc',
            align: 'center',
            lineSpacing: 3,
          },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }
  }

  private drawGameOverPanel(
    data: RunResult,
    best: { coins: number; score: number } | undefined,
  ): void {
    const panelY = 268;
    const panelW = 446;
    const panelH = 190;
    this.drawParchmentPanel(GAME.WIDTH / 2, panelY, panelW, panelH);

    const iconX = 310;
    const labelX = 336;
    const valueX = 648;
    const rows: Array<{ y: number; icon: string; label: string; value: string }> = [
      { y: 214, icon: TEX.coin, label: 'Coins Collected', value: `${data.coins}` },
      { y: 256, icon: RESULT_TEX.star, label: 'Score', value: `${data.score}` },
    ];

    for (const row of rows) {
      this.add.image(iconX, row.y, row.icon).setScale(1).setDepth(DEPTH.overlay);
      this.add
        .text(labelX, row.y, row.label, {
          fontFamily: GAME.FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#4b2416',
        })
        .setOrigin(0, 0.5)
        .setDepth(DEPTH.overlay);
      this.add
        .text(valueX, row.y, row.value, {
          fontFamily: GAME.MONO,
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#7a2130',
        })
        .setOrigin(1, 0.5)
        .setDepth(DEPTH.overlay);
    }

    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.lineStyle(1.5, 0xc8a978, 0.9);
    g.lineBetween(288, 290, 672, 290);

    this.add.image(iconX, 322, RESULT_TEX.statCrown).setScale(1).setDepth(DEPTH.overlay);
    const bestLine = best
      ? `Best on this level: ${best.coins} coins · ${best.score} pts`
      : 'Montri awaits — give it another go!';
    this.add
      .text(labelX, 322, bestLine, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#6b3e1d',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.overlay);
  }

  /** Draw a royal cream-and-gold portrait alcove so 2x pixel sprites read crisply. */
  private drawCharacterAlcove(x: number, y: number, name: string, victory: boolean): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    const w = 114;
    const h = 132;
    const left = x - w / 2;
    const top = y - h / 2;

    g.fillStyle(0x1f0a10, 0.65);
    g.fillRoundedRect(left + 3, top + 5, w, h, 14);

    g.fillStyle(victory ? 0xf6e9cf : 0xe3d0b5, 0.96);
    g.fillRoundedRect(left, top, w, h, 12);

    g.lineStyle(3, victory ? 0xf4c94f : 0xc89b4b, 1);
    g.strokeRoundedRect(left, top, w, h, 12);
    g.lineStyle(1.5, 0x7a2130, 0.65);
    g.strokeRoundedRect(left + 5, top + 5, w - 10, h - 10, 9);

    g.fillStyle(0x7a2130, 1);
    g.fillRoundedRect(x - 42, y + h / 2 - 14, 84, 22, 6);
    g.lineStyle(1.5, 0xf4c94f, 0.95);
    g.strokeRoundedRect(x - 42, y + h / 2 - 14, 84, 22, 6);

    this.add
      .text(x, y + h / 2 - 3, name, {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fff3dc',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 1);
  }

  private spawnCelebrationCharacters(): void {
    const gopalX = 118;
    const montriX = GAME.WIDTH - 118;
    const alcoveY = 286;

    this.drawCharacterAlcove(gopalX, alcoveY, 'GOPAL', true);
    this.drawCharacterAlcove(montriX, alcoveY, 'MONTRI', true);

    const gopal = this.add
      .sprite(gopalX, alcoveY - 6, PLAYER_SPEC.texture, 0)
      .setScale(2)
      .setDepth(DEPTH.overlay);
    gopal.play('player-idle');

    this.tweens.add({
      targets: gopal,
      y: alcoveY - 14,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .image(montriX, alcoveY - 6, TEX.montri)
      .setScale(2)
      .setFlipX(true)
      .setDepth(DEPTH.overlay);
  }

  private spawnDefeatedCharacters(): void {
    const gopalX = 118;
    const montriX = GAME.WIDTH - 118;
    const alcoveY = 286;

    this.drawCharacterAlcove(gopalX, alcoveY, 'GOPAL', false);
    this.drawCharacterAlcove(montriX, alcoveY, 'MONTRI', false);

    const gopal = this.add
      .sprite(gopalX, alcoveY - 4, PLAYER_SPEC.texture, 15)
      .setScale(2)
      .setDepth(DEPTH.overlay);

    const swirl = this.add.graphics().setDepth(DEPTH.overlay);
    swirl.lineStyle(2, 0x7a2130, 0.9);
    swirl.beginPath();
    for (let t = 0; t <= Math.PI * 3.2; t += 0.25) {
      const r = 1.5 + t * 1.1;
      const sx = gopal.x + Math.cos(t) * r;
      const sy = alcoveY - 48 + Math.sin(t) * (r * 0.6);
      if (t === 0) swirl.moveTo(sx, sy);
      else swirl.lineTo(sx, sy);
    }
    swirl.strokePath();

    this.add
      .image(montriX, alcoveY - 6, TEX.montri)
      .setScale(2)
      .setFlipX(true)
      .setDepth(DEPTH.overlay);
  }

  private spawnCelebrationParticles(): void {
    const emitter = this.add.particles(GAME.WIDTH / 2, 160, TEX.particle, {
      x: { min: -340, max: 340 },
      y: { min: -60, max: 160 },
      speedY: { min: -35, max: -12 },
      speedX: { min: -14, max: 14 },
      lifespan: 2400,
      frequency: 190,
      scale: { start: 0.75, end: 0 },
      alpha: { start: 0.7, end: 0 },
      tint: [0xf4c94f, 0xfff3dc, 0xffd166],
    });
    emitter.setDepth(DEPTH.overlay - 1);
  }

  private drawControlsFooter(hasNext: boolean): void {
    const label = hasNext
      ? 'ENTER  Next Level   ·   R  Retry   ·   ESC  Level Select'
      : 'ENTER / ESC  Level Select   ·   R  Retry';

    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    const pw = 450;
    const ph = 26;
    const py = GAME.HEIGHT - 22;
    g.fillStyle(0x230b12, 0.88);
    g.fillRoundedRect(GAME.WIDTH / 2 - pw / 2, py - ph / 2, pw, ph, 13);
    g.lineStyle(1.5, 0xf4c94f, 0.55);
    g.strokeRoundedRect(GAME.WIDTH / 2 - pw / 2, py - ph / 2, pw, ph, 13);

    this.add
      .text(GAME.WIDTH / 2, py, label, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#f6e9cf',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);
  }

  private startNext(levelId: string): void {
    gameState.startLevel(levelId);
    this.scene.start(SCENES.GAME, { levelId });
  }

  private retry(): void {
    gameState.startRun(this.result.levelId);
    this.scene.start(SCENES.GAME, { levelId: this.result.levelId });
  }

  private toSelect(): void {
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}
