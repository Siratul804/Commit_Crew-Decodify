import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_REPLY,
  aheadOf,
  aiAvailable,
  buildSystemPrompt,
  buildUserPrompt,
  fallbackLine,
  getAdvice,
  levelFacts,
  offlineLines,
  validateReply,
  type AdvisorContext,
} from '@/ai/advisor';
import type { LevelDef } from '@/types';
import l13 from '@/levels/world1/1-3.json';
import l14 from '@/levels/world1/1-4.json';

const level13 = l13 as unknown as LevelDef;
const level14 = l14 as unknown as LevelDef;
const BANGLA = /[ঀ-৿]/;

const ctx = (over: Partial<AdvisorContext> = {}): AdvisorContext => ({
  levelId: '1-3',
  levelName: level13.name,
  objective: level13.objective?.text,
  objectiveDone: false,
  coins: 3,
  lives: 2,
  deaths: 1,
  ahead: [],
  ...over,
});

describe('advisor context', () => {
  it('reads true facts from the level JSON', () => {
    const facts = levelFacts(level13);
    expect(facts).toContain('মাছওয়ালা');
    expect(facts).toContain('ইলিশ');
    expect(levelFacts(level14)).toContain('ভূত');
    expect(buildSystemPrompt(level14)).toContain('আপনি');
  });

  it('finds hazards ahead of the player', () => {
    const seller = (level13.objects ?? []).find((o) => o.type === 'enemy.fishseller')!;
    expect(aheadOf(level13, seller.x - 3)).toContain('fishseller');
    expect(aheadOf(level13, level13.map[0]!.length + 5)).toEqual([]);
  });

  it('puts state into the user prompt', () => {
    const prompt = buildUserPrompt(ctx({ ahead: ['ghost'] }), 'কী করব?');
    expect(prompt).toContain('এখনও বাকি');
    expect(prompt).toContain('ভূত');
  });
});

describe('reply validation', () => {
  it('accepts short Bangla, trims quotes', () => {
    expect(validateReply('  "আগে ইলিশটা নিন!"  ')).toBe('আগে ইলিশটা নিন!');
  });
  it('rejects empty, non-Bangla and long replies', () => {
    expect(validateReply('')).toBeNull();
    expect(validateReply(null)).toBeNull();
    expect(validateReply('Go get the fish!')).toBeNull();
    expect(validateReply('ক'.repeat(MAX_REPLY + 1))).toBeNull();
  });
});

describe('offline fallback', () => {
  afterEach(() => vi.restoreAllMocks());

  it('has at least 3 Bangla lines for every level and state', () => {
    for (const id of ['1-1', '1-2', '1-3', '1-4', '1-5']) {
      const lines = offlineLines(id)!;
      for (const group of [lines.todo, lines.done, lines.how]) {
        expect(group.length).toBeGreaterThanOrEqual(3);
        for (const line of group) {
          expect(line).toMatch(BANGLA);
          expect(line.length).toBeLessThanOrEqual(MAX_REPLY);
        }
      }
    }
  });

  it('matches the objective state', () => {
    expect(offlineLines('1-3')!.todo).toContain(fallbackLine(ctx(), 'what', () => 0));
    expect(offlineLines('1-3')!.done).toContain(fallbackLine(ctx({ objectiveDone: true }), 'what', () => 0));
    expect(fallbackLine(ctx({ ahead: ['ghost'] }), 'how', () => 0)).toContain('ভূত');
  });

  it('makes no network request when AI is not configured', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    expect(aiAvailable()).toBe(false);
    const advice = await getAdvice(level13, ctx(), 'what', 'আমি এখন কী করব?');
    expect(advice.source).toBe('offline');
    expect(advice.text).toMatch(BANGLA);
    expect(spy).not.toHaveBeenCalled();
  });
});
