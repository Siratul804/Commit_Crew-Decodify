import { describe, expect, it } from 'vitest';
import { AIR_JUMP_STRENGTH, AirJumps } from '@/entities/airJumps';

describe('AirJumps', () => {
  it('allows exactly one air jump until refilled', () => {
    const jumps = new AirJumps(1);
    expect(jumps.use()).toBe(true);
    expect(jumps.use()).toBe(false);
    expect(jumps.remaining).toBe(0);
    jumps.refill();
    expect(jumps.remaining).toBe(1);
    expect(jumps.use()).toBe(true);
  });

  it('is weaker than a full jump', () => {
    expect(AIR_JUMP_STRENGTH).toBeGreaterThan(0.8);
    expect(AIR_JUMP_STRENGTH).toBeLessThan(0.9);
  });
});
