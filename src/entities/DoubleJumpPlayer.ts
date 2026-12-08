import { TUNING } from '@/config/physics';
import { dustPuff } from '@/core/fx';
import { Player } from '@/entities/Player';
import { playSfx } from '@/systems/Sfx';
import { AIR_JUMP_STRENGTH, AirJumps } from '@/entities/airJumps';

/**
 * Gopal with one extra jump in the air. Refilled on landing, stomping and
 * springs, and available after walking off a ledge.
 */
export class DoubleJumpPlayer extends Player {
  readonly airJumps = new AirJumps(1);

  override update(time: number, delta: number): void {
    if (this.body.blocked.down) this.airJumps.refill();
    super.update(time, delta);
  }

  protected override tryAirJump(): boolean {
    if (!this.airJumps.use()) return false;
    this.body.setVelocityY(-TUNING.jumpVelocity * AIR_JUMP_STRENGTH);
    dustPuff(this.scene, this.x, this.body.bottom);
    playSfx('doubleJump');
    return true;
  }

  override bounce(strength?: number): void {
    super.bounce(strength);
    this.airJumps.refill();
  }

  override springBounce(): void {
    super.springBounce();
    this.airJumps.refill();
  }
}
