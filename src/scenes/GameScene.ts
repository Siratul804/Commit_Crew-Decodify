import { playSfx } from '@/systems/Sfx';
import { aheadOf, type AdvisorContext } from '@/ai/advisor';
import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { FishSeller } from '@/entities/enemies/FishSeller';
import type { Hilsa } from '@/entities/Hilsa';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { startLevelMusic, stopMusic } from '@/systems/MenuAudio';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  pickups: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;

  private finished = false;
  private objectiveDone = false;
  private lastExitHint = 0;
  private dying = false;
  private tuning?: TuningPanel;
  private encounteredNpcs = new Set<Npc>();
  private encounterTimers: Phaser.Time.TimerEvent[] = [];
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private newRecord = false;
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    startLevelMusic(this);
    this.finished = false;
    this.dying = false;
    this.newRecord = false;
    this.platformPrev.clear();
    this.encounteredNpcs.clear();
    this.clearEncounterTimers();
    gameState.startLevel(def.id);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE, def.id);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      pickups: this.physics.add.group({ allowGravity: false }),
    };
    this.objectiveDone = false;

    this.level = new LevelManager(this, def);
    this.level.build();

    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);

    this.setupCamera();
    this.setupCollisions();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });

    this.bindKeys();

    const offAdvisor = bus.on('advisor:open', () => this.openAdvisor());
    this.events.once('shutdown', () => {
      offAdvisor();
      this.scene.stop(SCENES.ADVISOR);
      this.scene.stop(SCENES.HUD);
      this.clearEncounterTimers();
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    this.player.update(time, delta);
    this.carryRiders();
    this.checkGoalCrossed();
    this.checkFinaleEncounters(time);

    if (this.player.x < 16) this.player.x = 16;
    if (this.player.x > this.level.widthPx - 16) this.player.x = this.level.widthPx - 16;
    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.pickups, (_p, object) => {
      const fish = object as Hilsa;
      if (!fish.collect()) return;
      this.objectiveDone = true;
      playSfx('pickup');
      gameState.addScore(250);
      this.burst(fish.x, fish.y, 0xf4c94f, 14);
      bus.emit('objective:changed', { done: true });
      bus.emit('toast', { text: "Got it! Now let's get out of here!" });
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer();
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => this.tryCompleteAtGoal());
    }
  }

  private tryCompleteAtGoal(): void {
    const waitingOnPickup = this.groups.pickups.countActive(true) > 0;
    if (waitingOnPickup && !this.objectiveDone) {
      if (this.time.now - this.lastExitHint > 2500) {
        this.lastExitHint = this.time.now;
        bus.emit('toast', { text: this.levelDef.objective?.text ?? 'Finish the objective first!' });
      }
      return;
    }
    this.completeLevel();
  }

  private checkGoalCrossed(): void {
    const goal = this.level.goal;
    if (!goal || this.finished || this.dying) return;
    const waitingOnPickup = this.groups.pickups.countActive(true) > 0;
    if (waitingOnPickup && !this.objectiveDone) return;
    if (this.player.x >= goal.x - 16 && this.player.y <= goal.y + 16) {
      this.completeLevel();
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-H', () => this.openAdvisor());
    this.input.keyboard?.on('keydown-R', () => {
      if (this.finished || this.dying || !gameState.canRestart()) return;
      this.scene.restart({ levelId: this.levelDef.id });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    gameState.addCoin();
    playSfx('coin');
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;

    const player = this.player;
    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (stomping) {
      enemy.kill();
      playSfx('stomp');
      player.bounce();
      gameState.addScore(enemy.points);
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    playSfx('hurt');
    this.burst(player.x, player.y, 0xff6b6b, 5);
    if (enemy instanceof FishSeller) bus.emit('toast', { text: "Oi! Don't touch my fish!" });
    if (!gameState.loseLife()) this.gameOver();
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;
    this.clearEncounterTimers();

    this.player.kill();
    gameState.levelDeaths += 1;
    const alive = gameState.loseLife();
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id });
      else this.gameOver();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.dying = true;
    this.clearEncounterTimers();
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;
    playSfx('complete');
    this.clearEncounterTimers();
    if (this.levelDef.objective) {
      bus.emit('objective:changed', { done: true });
      bus.emit('toast', { text: this.levelDef.objective.completeText ?? 'Level complete!' });
    }

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    const previousBest = save.bestFor(this.levelDef.id);
    this.newRecord = !previousBest || gameState.levelScore > previousBest.score;
    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.levelScore,
    });
    gameState.finishLevel();

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    if (!next) {
      this.burst(this.player.x - 24, this.player.y - 38, 0xf4c94f, 18);
      this.burst(this.player.x + 24, this.player.y - 38, 0xff8ba5, 16);
    }
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(next ? 550 : 900, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
      newRecord: outcome === 'complete' && this.newRecord,
    };

    this.scene.stop(SCENES.HUD);
    stopMusic();
    this.scene.start(SCENES.RESULT, result);
  }

  private openAdvisor(): void {
    if (this.finished || this.dying || !this.scene.isActive()) return;
    const def = this.levelDef;
    const ctx: AdvisorContext = {
      levelId: def.id,
      levelName: def.name,
      objective: def.objective?.text,
      objectiveDone: this.objectiveDone,
      coins: gameState.levelCoins,
      lives: gameState.lives,
      deaths: gameState.levelDeaths,
      ahead: aheadOf(def, this.player.x / GAME.TILE_SIZE),
    };
    this.scene.pause();
    this.scene.launch(SCENES.ADVISOR, { def, ctx });
    this.scene.bringToTop(SCENES.ADVISOR);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  private clearEncounterTimers(): void {
    for (const timer of this.encounterTimers) timer.remove(false);
    this.encounterTimers = [];
  }

  private checkFinaleEncounters(time: number): void {
    if (this.levelDef.id !== '1-5') return;
    for (const child of this.groups.npcs.getChildren()) {
      const npc = child as Npc;
      if (this.encounteredNpcs.has(npc)) continue;

      if (npc.npcName === 'Montri' && npc.x > this.level.widthPx * 0.5 && Math.abs(this.player.x - npc.x) < 96) {
        this.encounteredNpcs.add(npc);
        npc.talk(time);
        bus.emit('toast', { text: 'Montri: You made it this far? Guards, stop him!' });
        this.encounterTimers.push(
          this.time.delayedCall(2400, () => {
            if (!this.finished && !this.dying) {
              bus.emit('toast', { text: 'Gopal: Out of the way, Minister — His Majesty will hear the truth!' });
            }
          }),
        );
      } else if (npc.npcName.startsWith('Raja') && Math.abs(this.player.x - npc.x) < 84) {
        this.encounteredNpcs.add(npc);
        npc.talk(time);
      }
    }
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
