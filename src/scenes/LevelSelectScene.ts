import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { BG_KEY, createBackground } from '@/core/background';
import { WORLDS } from '@/levels/worlds';
import { save } from '@/systems/SaveManager';
import { gameState } from '@/systems/GameState';
import type { LevelDef } from '@/types';

interface LevelPreview {
  id: string;
  name: string;
  description: string;
  swatch: number;
}

/** Level 1-5: card only, no map or gameplay yet. See PROJECT_RULES.md. */
const UPCOMING_LEVELS: LevelPreview[] = [
  {
    id: '1-5',
    name: "Gopal's Greatest Trick",
    description: "Outsmart the king's guards and reach the throne before getting caught.",
    swatch: 0x7a2130,
  },
];

interface Card {
  id: string;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  playable: boolean;
  locked: boolean;
}

const CARD_WIDTH = 164;
const CARD_HEIGHT = 178;
const CARD_GAP = 18;

/**
 * Level select. Shows every real level plus "coming soon" cards for levels
 * that have no map yet, greys out locked ones, and starts the chosen level.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    const theme = resolveTheme('meadow');
    createBackground(this, theme, GAME.WIDTH, '1-1');
    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x2a0d14, 0.6).setOrigin(0).setDepth(DEPTH.hills + 1);

    this.add
      .text(GAME.WIDTH / 2, 54, 'Choose a Level', {
        fontFamily: GAME.FONT,
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#f4c94f',
        stroke: '#5c1a26',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME.WIDTH / 2, 94, 'Beat a level to unlock the next one', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#f6e9cf',
      })
      .setOrigin(0.5);

    const realLevels = WORLDS.flatMap((world) => world.levels);
    const total = realLevels.length + UPCOMING_LEVELS.length;
    const cardY = 250;

    realLevels.forEach((level, i) => this.createLevelCard(level, i, total, cardY));
    UPCOMING_LEVELS.forEach((preview, i) =>
      this.createPreviewCard(preview, realLevels.length + i, total, cardY),
    );

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 34,
        '← →  select        ENTER  play        1-9  quick play        U  unlock all        ESC  back',
        { fontFamily: GAME.MONO, fontSize: '13px', color: '#f6e9cf' },
      )
      .setOrigin(0.5);

    this.select(0);

    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.startSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.startSelected());
    this.input.keyboard?.on('keydown-U', () => {
      save.unlockAll(WORLDS.flatMap((w) => w.levels.map((l) => l.id)));
      this.scene.restart();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SCENES.TITLE));
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  private cardX(index: number, total: number): number {
    const totalWidth = total * CARD_WIDTH + (total - 1) * CARD_GAP;
    return GAME.WIDTH / 2 - totalWidth / 2 + CARD_WIDTH / 2 + index * (CARD_WIDTH + CARD_GAP);
  }

  /** Real level art, cropped to a gold-framed thumbnail with a number plate. */
  private thumb(levelId: string, dim: boolean): Phaser.GameObjects.GameObject[] {
    const w = CARD_WIDTH - 16;
    const h = 74;
    const cy = -CARD_HEIGHT / 2 + 8 + h / 2;
    const img = this.add.image(0, cy, BG_KEY[levelId]?.key ?? 'bg-court');
    img.setScale(Math.max(w / img.width, h / img.height));
    const tint = BG_KEY[levelId]?.tint;
    if (tint !== undefined) img.setTint(tint);
    if (dim) img.setTint(0x777777);
    const mask = this.add.rectangle(0, cy, w, h, 0xffffff, 0).setOrigin(0.5).setVisible(false);
    img.setCrop(
      (img.width - w / img.scaleX) / 2,
      (img.height - h / img.scaleY) / 2,
      w / img.scaleX,
      h / img.scaleY,
    );
    mask.destroy();
    const border = this.add.rectangle(0, cy, w, h).setStrokeStyle(2, 0xf4c94f, 1);
    const plate = this.add.rectangle(-w / 2 + 16, cy - h / 2 + 11, 28, 18, 0x5c1a26, 1).setStrokeStyle(1, 0xf4c94f, 1);
    const num = this.add
      .text(-w / 2 + 16, cy - h / 2 + 11, levelId, { fontFamily: GAME.MONO, fontSize: '11px', color: '#fff3dc' })
      .setOrigin(0.5);
    return [img, border, plate, num];
  }

  private createLevelCard(level: LevelDef, index: number, total: number, y: number): void {
    const unlocked = save.isUnlocked(level.id);
    const x = this.cardX(index, total);

    const frame = this.add
      .rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT, 0x2a1810, 0.94)
      .setOrigin(0.5);
    frame.setStrokeStyle(2, 0xf4c94f, 0.3);

    const art = this.thumb(level.id, !unlocked);

    const name = this.add
      .text(0, 14, level.name, {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        color: unlocked ? '#fff3dc' : '#8a7a66',
        align: 'center',
        wordWrap: { width: CARD_WIDTH - 18 },
      })
      .setOrigin(0.5);

    const best = save.bestFor(level.id);
    const stats = this.add
      .text(0, 58, best ? `best  ${best.coins}c · ${best.score}pt` : 'not played yet', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#d8c3a5',
        align: 'center',
      })
      .setOrigin(0.5);

    const coinTotal = (level.objects ?? []).filter((o) => o.type === 'coin').length;
    const earned = !best ? 0 : best.coins >= coinTotal && coinTotal > 0 ? 3 : best.coins * 2 >= coinTotal ? 2 : 1;
    const stars = this.add
      .text(0, 42, '★'.repeat(earned) + '☆'.repeat(3 - earned), {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: earned ? '#f4c94f' : '#6b5d4d',
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, CARD_HEIGHT / 2 - 12, unlocked ? 'PLAY' : 'LOCKED', {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: unlocked ? '#7ef28f' : '#c97a7a',
      })
      .setOrigin(0.5);

    const container = this.add.container(x, y, [frame, ...art, name, stars, stats, badge]);
    container.setSize(CARD_WIDTH, CARD_HEIGHT);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ id: level.id, container, frame, playable: true, locked: !unlocked });
  }

  private createPreviewCard(preview: LevelPreview, index: number, total: number, y: number): void {
    const x = this.cardX(index, total);

    const frame = this.add
      .rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT, 0x1a1410, 0.94)
      .setOrigin(0.5);
    frame.setStrokeStyle(2, 0xffffff, 0.12);

    const art = this.thumb(preview.id, true);

    const name = this.add
      .text(0, 14, preview.name, {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        color: '#9c8a74',
        align: 'center',
        wordWrap: { width: CARD_WIDTH - 18 },
      })
      .setOrigin(0.5);

    const desc = this.add
      .text(0, 54, preview.description, {
        fontFamily: GAME.MONO,
        fontSize: '8px',
        color: '#6b5d4d',
        align: 'center',
        lineSpacing: 2,
        wordWrap: { width: CARD_WIDTH - 24 },
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, CARD_HEIGHT / 2 - 10, 'COMING SOON', {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#8a7a66',
      })
      .setOrigin(0.5);

    const container = this.add.container(x, y, [frame, ...art, name, desc, badge]);
    container.setSize(CARD_WIDTH, CARD_HEIGHT);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ id: preview.id, container, frame, playable: false, locked: true });
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = (index + this.cards.length) % this.cards.length;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      const base = card.playable ? 0x2a1810 : 0x1a1410;
      card.frame.setStrokeStyle(
        active ? 3 : 2,
        active ? 0xffd166 : card.playable ? 0xf4c94f : 0xffffff,
        active ? 0.95 : card.playable ? 0.3 : 0.12,
      );
      card.frame.setFillStyle(active ? base + 0x100604 : base, 0.94);
    });
  }

  private move(delta: number): void {
    this.select(this.selected + delta);
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;

    if (!card.playable || card.locked) {
      this.cameras.main.shake(120, 0.004);
      return;
    }

    gameState.startRun(card.id);
    this.scene.start(SCENES.GAME, { levelId: card.id });
  }
}
