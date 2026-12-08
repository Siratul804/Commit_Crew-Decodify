import Phaser from 'phaser';
// Side-effect import: registers every entity type used by level JSON.
import '@/content';

import { GAME } from '@/config/game';
import { TUNING } from '@/config/physics';
import { BootScene, PreloadScene, TitleScene } from '@/scenes/BootScene';
import { GameScene } from '@/scenes/GameScene';
import { HudScene } from '@/scenes/HudScene';
import { LevelSelectScene } from '@/scenes/LevelSelectScene';
import { PauseScene } from '@/scenes/PauseScene';
import { ResultScene } from '@/scenes/ResultScene';
import { AdvisorScene } from '@/scenes/AdvisorScene';
import '@fontsource/noto-sans-bengali/bengali-400.css';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME.WIDTH,
  height: GAME.HEIGHT,
  backgroundColor: '#0d1117',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: TUNING.gravity },
      // Flip this to true to see every collision body. Very useful.
      debug: false,
    },
  },
  scene: [
    BootScene,
    PreloadScene,
    TitleScene,
    LevelSelectScene,
    GameScene,
    HudScene,
    PauseScene,
    ResultScene,
    AdvisorScene,
  ],
};

const game = new Phaser.Game(config);

// Prevent arrow keys / space from scrolling the page *after* Phaser processes them.
if (typeof window !== 'undefined') {
  const SCROLL_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
  window.addEventListener(
    'keydown',
    (event) => {
      if (SCROLL_KEYS.has(event.code)) event.preventDefault();
    },
    { passive: false },
  );
}

declare global {
  interface Window {
    /** Exposed for Playwright and for poking at the game in devtools. */
    __DECODIFY__?: Phaser.Game;
  }
}

window.__DECODIFY__ = game;

export default game;

// Warm the Bengali font so the advisor's first answer renders cleanly.
void document.fonts?.load('16px "Noto Sans Bengali"').catch(() => undefined);
