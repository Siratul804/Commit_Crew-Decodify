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

  private wasGrounded = true;
  private lastVy = 0;
  private boundsFrozen = false;

  override update(time: number, delta: number): void {
    if (!this.boundsFrozen) {
      // Squash/stretch is visual only: stop Arcade resizing the body with scale.
      const body = this.body;
      const measure = body.updateBounds.bind(body);
      body.updateBounds = () => {
        const sx = this.scaleX;
        const sy = this.scaleY;
        this.scaleX = 1;
        this.scaleY = 1;
        const resized = measure();
        this.scaleX = sx;
        this.scaleY = sy;
        return resized;
      };
      this.boundsFrozen = true;
    }
    const grounded = this.body.blocked.down;
    if (grounded) this.airJumps.refill();
    if (grounded && !this.wasGrounded && this.lastVy > 260) {
      dustPuff(this.scene, this.x, this.body.bottom, 5);
      this.squash(1.22, 0.8);
    }
    super.update(time, delta);
    if (this.wasGrounded && this.body.velocity.y < -TUNING.jumpVelocity * 0.8) this.squash(0.82, 1.2);
    this.wasGrounded = grounded;
    this.lastVy = this.body.velocity.y;
  }

  private squash(sx: number, sy: number): void {
    this.scene.tweens.killTweensOf(this);
    this.setScale(sx, sy);
    this.scene.tweens.add({ targets: this, scaleX: 1, scaleY: 1, duration: 160, ease: 'Back.easeOut' });
  }

  protected override tryAirJump(): boolean {
    if (!this.airJumps.use()) return false;
    this.body.setVelocityY(-TUNING.jumpVelocity * AIR_JUMP_STRENGTH);
    dustPuff(this.scene, this.x, this.body.bottom);
    this.squash(0.85, 1.15);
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
