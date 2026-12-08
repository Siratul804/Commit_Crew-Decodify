import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import {
  QUICK_QUESTIONS,
  getAdvice,
  type AdvisorContext,
  type QuestionKind,
} from '@/ai/advisor';
import { input } from '@/systems/InputManager';
import type { LevelDef } from '@/types';

export const BN_FONT = '"Noto Sans Bengali", ' + GAME.FONT;
export const ADVISOR_TEX = 'advisor';

interface AdvisorData {
  def: LevelDef;
  ctx: AdvisorContext;
}

/**
 * The রাজ-পণ্ডিত panel. Opened over a paused GameScene; answers arrive
 * asynchronously and are dropped if the panel has closed in the meantime.
 */
export class AdvisorScene extends Phaser.Scene {
  private data_!: AdvisorData;
  private answer!: Phaser.GameObjects.Text;
  private tag!: Phaser.GameObjects.Text;
  private field?: HTMLInputElement;
  private requestId = 0;
  private open = false;

  constructor() {
    super(SCENES.ADVISOR);
  }

  create(data: AdvisorData): void {
    this.data_ = data;
    this.open = true;
    this.requestId = 0;

    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x0b0612, 0.62).setOrigin(0).setDepth(DEPTH.overlay);
    this.add
      .rectangle(GAME.WIDTH / 2, GAME.HEIGHT / 2, 720, 370, 0x2a1020, 0.97)
      .setStrokeStyle(3, 0xf4c94f, 1)
      .setDepth(DEPTH.overlay);

    const portrait = this.add.image(228, GAME.HEIGHT / 2 + 8, ADVISOR_TEX).setDepth(DEPTH.overlay);
    portrait.setScale(Math.min(300 / portrait.height, 190 / portrait.width));

    const text = (x: number, y: number, s: string, size: number, color: string) =>
      this.add
        .text(x, y, s, { fontFamily: BN_FONT, fontSize: `${size}px`, color, padding: { top: 6, bottom: 2 } })
        .setDepth(DEPTH.overlay);

    text(340, 92, 'রাজ-পণ্ডিত', 26, '#f4c94f');
    text(340, 128, 'রাজসভার বুদ্ধিমান সহকারী', 13, '#d8c3a5');

    QUICK_QUESTIONS.forEach((q, i) => {
      const t = text(340, 162 + i * 34, `${i + 1}   ${q.text}`, 16, '#fff3dc')
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => t.setColor('#f4c94f'))
        .on('pointerout', () => t.setColor('#fff3dc'))
        .on('pointerdown', () => this.askQuestion(q.kind, q.text));
    });

    this.answer = text(340, 316, 'একটা প্রশ্ন বেছে নিন, বা নিচে লিখুন।', 16, '#fff3dc');
    this.answer.setWordWrapWidth(450);
    this.tag = text(800, 92, '', 12, '#0b0612').setOrigin(1, 0).setBackgroundColor('#f4c94f');

    text(340, 418, '1-3 প্রশ্ন   ·   Enter পাঠান   ·   Esc বন্ধ', 12, '#9c8a74');

    this.input.keyboard?.on('keydown-ONE', () => this.quick(0));
    this.input.keyboard?.on('keydown-TWO', () => this.quick(1));
    this.input.keyboard?.on('keydown-THREE', () => this.quick(2));
    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.input.keyboard?.on('keydown-H', () => this.close());

    this.createField();
    this.scale.on('resize', this.placeField, this);
    this.events.once('shutdown', () => this.cleanup());
  }

  private quick(index: number): void {
    const q = QUICK_QUESTIONS[index];
    if (q) this.askQuestion(q.kind, q.text);
  }

  private askQuestion(kind: QuestionKind, question: string): void {
    if (!this.open) return;
    const id = ++this.requestId;
    this.answer.setText('পণ্ডিতমশাই ভাবছেন…');
    this.tag.setText('');
    void getAdvice(this.data_.def, this.data_.ctx, kind, question).then((advice) => {
      // Ignore late replies: panel closed, level restarted, or a newer question.
      if (!this.open || id !== this.requestId) return;
      this.answer.setText(advice.text);
      this.tag.setText(advice.source === 'ai' ? ' AI ' : ' অফলাইন ');
    });
  }

  private createField(): void {
    if (typeof document === 'undefined') return;
    const field = document.createElement('input');
    field.type = 'text';
    field.maxLength = 120;
    field.placeholder = 'নিজের প্রশ্ন লিখুন…';
    field.setAttribute('aria-label', 'Ask the royal advisor');
    Object.assign(field.style, {
      position: 'absolute',
      zIndex: '20',
      background: '#fff3dc',
      color: '#2a1020',
      border: '2px solid #f4c94f',
      borderRadius: '4px',
      padding: '2px 8px',
      fontFamily: '"Noto Sans Bengali", sans-serif',
      boxSizing: 'border-box',
    });
    // Keep typing out of the game: main.ts, InputManager and Phaser all listen on window.
    const stop = (event: KeyboardEvent): void => {
      event.stopPropagation();
      if (event.type !== 'keydown') return;
      if (event.key === 'Escape') this.close();
      if (event.key === 'Enter' && field.value.trim()) {
        this.askQuestion('custom', field.value.trim());
        field.value = '';
      }
    };
    field.addEventListener('keydown', stop);
    field.addEventListener('keyup', stop);
    document.body.appendChild(field);
    this.field = field;
    this.placeField();
  }

  private placeField(): void {
    const field = this.field;
    if (!field) return;
    const rect = this.game.canvas.getBoundingClientRect();
    const k = rect.width / GAME.WIDTH;
    Object.assign(field.style, {
      left: `${rect.left + window.scrollX + 340 * k}px`,
      top: `${rect.top + window.scrollY + 268 * k}px`,
      width: `${450 * k}px`,
      height: `${34 * k}px`,
      fontSize: `${Math.max(12, 15 * k)}px`,
    });
  }

  private close(): void {
    if (!this.open) return;
    this.open = false;
    input.clearTransient();
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private cleanup(): void {
    this.open = false;
    this.requestId += 1;
    this.scale.off('resize', this.placeField, this);
    this.field?.remove();
    this.field = undefined;
  }
}
