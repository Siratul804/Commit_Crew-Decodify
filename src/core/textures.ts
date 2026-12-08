import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * All art in the starter is **generated at runtime** with the canvas API.
 *
 * That is a deliberate choice:
 *  - no external asset downloads, no licensing questions
 *  - every pixel is replaceable — see docs/ASSETS.md
 *  - participants can read exactly how a sprite is made
 *
 * Characters and the coin are PNG sprites in public/assets/ (loaded in
 * PreloadScene); everything else is drawn here.
 *
 * Decodify: Gopal Bhar — The Royal Trouble. Palette: terracotta, maroon,
 * mustard-gold and cream, per PROJECT_RULES.md.
 */

export const TEX = {
  hero: 'hero',
  seller: 'seller',
  hilsa: 'hilsa',
  ghost: 'ghost',
  key: 'key',
  walker: 'walker',
  npc: 'npc',
  raja: 'raja',
  montri: 'montri',
  coin: 'coin',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
} as const;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */
/** Palace floor: terracotta masonry with a mustard-gold trim on exposed tops. */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#8a4a2e';
  ctx.fillRect(0, 0, 32, 32);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.fillRect(0, 22, 32, 10);

  const rand = seededRandom(7);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 10 + Math.floor(rand() * 20), 3, 2);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 4 + Math.floor(rand() * 16), 2, 2);
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  ctx.fillStyle = '#e8b33d';
  ctx.fillRect(0, 0, 32, 8);
  ctx.fillStyle = '#f4c94f';
  ctx.fillRect(0, 0, 32, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 8, 32, 2);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  for (let i = 0; i < 4; i++) ctx.fillRect(3 + i * 8, 2, 4, 2);
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(0, 6, 32, 8);
  ctx.fillStyle = '#e8b33d';
  ctx.fillRect(0, 6, 32, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 12, 32, 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(6, 14, 3, 4);
  ctx.fillRect(23, 14, 3, 4);
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#3d2420';
  ctx.fillRect(2, 26, 28, 5);
  ctx.fillStyle = '#c9c0a8';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 12);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.fillRect(x + 3, 16, 1, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#4b2e2e';
  ctx.fillRect(3, 27, 26, 5);
  ctx.strokeStyle = '#e8b33d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();
  ctx.fillStyle = '#7a2130';
  rounded(ctx, 4, 11, 24, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#f4c94f';
  ctx.fillRect(6, 11, 20, 3);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#8a5a2e';
  rounded(ctx, 0, 2, 96, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#e8b33d';
  ctx.fillRect(2, 3, 92, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(2, 17, 92, 3);
  ctx.fillStyle = '#4b2e18';
  [10, 48, 86].forEach((x) => {
    circle(ctx, x, 11, 2);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------- items */

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  ctx.fillStyle = '#b9c2cc';
  ctx.fillRect(13, 6, 6, 90);
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(13, 6, 2, 90);
  circle(ctx, 16, 6, 4);
  ctx.fillStyle = '#f4c94f';
  ctx.fill();
  ctx.fillStyle = '#7a2130';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(31, 18);
  ctx.lineTo(19, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b33d';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(26, 14);
  ctx.lineTo(19, 18);
  ctx.closePath();
  ctx.fill();
}

/** The king's Hilsa: a silver fish with a gold rim so it reads as special. */
function drawHilsa(ctx: Ctx): void {
  ctx.clearRect(0, 0, 44, 24);
  ctx.fillStyle = '#f4c94f';
  ctx.beginPath();
  ctx.ellipse(20, 12, 20, 10, 0, 0, Math.PI * 2);
  ctx.moveTo(36, 12);
  ctx.lineTo(44, 3);
  ctx.lineTo(44, 21);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#cfd9e6';
  ctx.beginPath();
  ctx.ellipse(20, 12, 18, 8, 0, 0, Math.PI * 2);
  ctx.moveTo(35, 12);
  ctx.lineTo(42, 5);
  ctx.lineTo(42, 19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5f7fa8';
  ctx.beginPath();
  ctx.ellipse(20, 8, 15, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(8, 13, 22, 3);
  ctx.fillStyle = '#1b2a4a';
  ctx.fillRect(7, 9, 3, 3);
}

/** Spooky-funny Bengali palace ghost with a lavender glow. */
function drawGhost(ctx: Ctx): void {
  ctx.clearRect(0, 0, 44, 44);

  // Subtle spectral aura.
  ctx.fillStyle = 'rgba(154, 108, 255, 0.24)';
  circle(ctx, 22, 22, 20);
  ctx.fill();

  // Flowing ghostly body with scalloped bottom wisps.
  ctx.fillStyle = '#e7ecff';
  ctx.strokeStyle = '#53458a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(22, 18, 13, Math.PI, 0);
  ctx.lineTo(35, 36);
  ctx.lineTo(30, 32);
  ctx.lineTo(25, 37);
  ctx.lineTo(20, 32);
  ctx.lineTo(15, 37);
  ctx.lineTo(9, 33);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pale cyan shading along the trailing side.
  ctx.fillStyle = 'rgba(154, 180, 255, 0.45)';
  ctx.fillRect(12, 18, 5, 13);

  // Big expressive eyes + silly "Boooo!" mouth.
  ctx.fillStyle = '#241a4a';
  circle(ctx, 18, 17, 2.5);
  ctx.fill();
  circle(ctx, 27, 17, 2.5);
  ctx.fill();
  ctx.fillStyle = '#9a6cff';
  ctx.fillRect(17, 16, 1.5, 1.5);
  ctx.fillRect(26, 16, 1.5, 1.5);

  ctx.fillStyle = '#3b245e';
  ctx.beginPath();
  ctx.ellipse(22.5, 24, 3.2, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Ornate golden Royal Key with a maroon ruby jewel. */
function drawRoyalKey(ctx: Ctx): void {
  ctx.clearRect(0, 0, 36, 24);

  // Bow (ring) + shaft + teeth.
  ctx.fillStyle = '#f4c94f';
  ctx.strokeStyle = '#8a4a12';
  ctx.lineWidth = 1.6;
  circle(ctx, 9, 12, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillRect(15, 10, 17, 4);
  ctx.strokeRect(15, 10, 17, 4);
  ctx.fillRect(24, 14, 3, 5);
  ctx.strokeRect(24, 14, 3, 5);
  ctx.fillRect(29, 14, 3, 6);
  ctx.strokeRect(29, 14, 3, 6);

  // Maroon royal gem in the center of the bow + gold shine.
  ctx.fillStyle = '#7a2130';
  circle(ctx, 9, 12, 3);
  ctx.fill();
  ctx.fillStyle = '#fff3dc';
  ctx.fillRect(16, 11, 14, 1.5);
  ctx.fillRect(7, 8, 2, 2);
}

/** Generic attendant — the default Npc texture when no specific cast member is given. */
function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.strokeStyle = '#e8b33d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 7);
  ctx.lineTo(16, 3);
  ctx.stroke();
  circle(ctx, 16, 3, 2);
  ctx.fillStyle = '#f4c94f';
  ctx.fill();

  ctx.fillStyle = '#c9a877';
  rounded(ctx, 7, 7, 18, 20, 7);
  ctx.fill();
  ctx.fillStyle = '#7a2130';
  rounded(ctx, 9, 14, 14, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  circle(ctx, 13, 11, 1.4);
  ctx.fill();
  circle(ctx, 19, 11, 1.4);
  ctx.fill();
  ctx.fillStyle = '#5c1a26';
  rounded(ctx, 8, 26, 6, 4, 2);
  ctx.fill();
  rounded(ctx, 18, 26, 6, 4, 2);
  ctx.fill();
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.hilsa, 44, 24, drawHilsa);
  makeCanvas(scene, TEX.ghost, 44, 44, drawGhost);
  makeCanvas(scene, TEX.key, 36, 24, drawRoyalKey);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

}

