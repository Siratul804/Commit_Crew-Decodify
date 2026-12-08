/** Fraction of the normal jump the air jump gets. */
export const AIR_JUMP_STRENGTH = 0.85;

/** Pure air-jump bookkeeping, kept separate so it can be unit tested. */
export class AirJumps {
  private left: number;

  constructor(private readonly max = 1) {
    this.left = max;
  }

  get remaining(): number {
    return this.left;
  }

  refill(): void {
    this.left = this.max;
  }

  /** Spend one air jump. False when none are left. */
  use(): boolean {
    if (this.left <= 0) return false;
    this.left -= 1;
    return true;
  }
}
