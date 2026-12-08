import { bus } from '@/core/EventBus';

/**
 * Run state that must survive a scene restart: lives, coins, score.
 *
 * Kept as a module singleton on purpose — restarting the GameScene (death,
 * retry) should not wipe the run.
 */
class GameState {
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level (saved as the level best). */
  levelCoins = 0;
  currentLevelId = '';
  /** Coins and score held when the current level was entered. */
  entryCoins = 0;
  entryScore = 0;
  /** Times the current level has been (re)started since entry. 0 = first try. */
  levelAttempts = 0;
  /** Last checkpoint touched in the current level (restarts resume here). */
  checkpoint?: {
    x: number;
    y: number;
    coins: number;
    score: number;
    levelCoins: number;
    collected: number[];
    objectiveDone: boolean;
  };
  /** Deaths in the current level since entry. */
  levelDeaths = 0;

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.currentLevelId = '';
    this.checkpoint = undefined;
    this.levelCoins = 0;
    // The game scene calls startLevel(levelId) on create; that is the entry.
    void levelId;
  }

  /**
   * Called every time the game scene starts a level. A fresh entry snapshots
   * coins/score; a restart of the same level rolls them back to that snapshot,
   * so coins cannot be farmed by dying or pressing R.
   */
  startLevel(levelId: string): void {
    this.levelCoins = 0;
    if (levelId === this.currentLevelId) {
      const cp = this.checkpoint;
      this.coins = cp ? cp.coins : this.entryCoins;
      this.score = cp ? cp.score : this.entryScore;
      this.levelCoins = cp ? cp.levelCoins : 0;
      this.levelAttempts += 1;
    } else {
      this.currentLevelId = levelId;
      this.entryCoins = this.coins;
      this.entryScore = this.score;
      this.levelAttempts = 0;
      this.levelDeaths = 0;
      this.checkpoint = undefined;
    }
  }

  /** Mark the level finished so the next start of it counts as a new entry. */
  finishLevel(): void {
    this.currentLevelId = '';
    this.checkpoint = undefined;
  }

  /** Score earned in the current level only. */
  get levelScore(): number {
    return this.score - this.entryScore;
  }

  /** A level may only be restarted while the player has lives left. */
  canRestart(): boolean {
    return this.lives > 0;
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  reset(): void {
    this.checkpoint = undefined;
    this.entryCoins = 0;
    this.entryScore = 0;
    this.levelAttempts = 0;
    this.levelDeaths = 0;
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.currentLevelId = '';
  }
}

export const gameState = new GameState();
