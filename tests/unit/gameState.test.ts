import { beforeEach, describe, expect, it } from 'vitest';
import { gameState } from '@/systems/GameState';

describe('GameState level entry / restart', () => {
  beforeEach(() => gameState.reset());

  it('rolls coins and score back to the level-entry snapshot on restart', () => {
    gameState.startRun('1-1');
    gameState.startLevel('1-1');
    gameState.addCoin();
    gameState.addCoin();
    expect(gameState.coins).toBe(2);
    // Die / press R: the same level starts again.
    gameState.startLevel('1-1');
    expect(gameState.coins).toBe(0);
    expect(gameState.score).toBe(0);
    expect(gameState.levelCoins).toBe(0);
    expect(gameState.levelAttempts).toBe(1);
  });

  it('keeps run totals from earlier levels and scores only this level', () => {
    gameState.startRun('1-1');
    gameState.startLevel('1-1');
    gameState.addCoin();
    gameState.finishLevel();
    gameState.startLevel('1-2');
    gameState.addCoin();
    gameState.addCoin();
    expect(gameState.levelScore).toBe(20);
    gameState.startLevel('1-2');
    expect(gameState.coins).toBe(1);
    expect(gameState.score).toBe(10);
    expect(gameState.levelScore).toBe(0);
  });

  it('cannot farm coins by repeating collect + restart', () => {
    gameState.startRun('1-3');
    gameState.startLevel('1-3');
    for (let i = 0; i < 5; i++) {
      gameState.addCoin();
      gameState.startLevel('1-3');
    }
    expect(gameState.coins).toBe(0);
    expect(gameState.score).toBe(0);
  });

  it('refuses a restart once the last life is gone', () => {
    gameState.startRun('1-1');
    gameState.startLevel('1-1');
    expect(gameState.canRestart()).toBe(true);
    gameState.loseLife();
    gameState.loseLife();
    expect(gameState.loseLife()).toBe(false);
    expect(gameState.canRestart()).toBe(false);
  });

  it('replaying a finished level counts as a fresh entry', () => {
    gameState.startRun('1-1');
    gameState.startLevel('1-1');
    gameState.addCoin();
    gameState.finishLevel();
    gameState.startLevel('1-1');
    expect(gameState.levelAttempts).toBe(0);
    expect(gameState.coins).toBe(1);
  });
});
