import { expect, test, type Page } from '@playwright/test';

/**
 * End-to-end smoke tests.
 *
 * They prove the built game boots, reaches a level, survives input, completes
 * a level, unlocks the next one, and starts it — all without a runtime error.
 *
 *   npx playwright install chromium
 *   npm run test:e2e
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene: any) => scene.scene.key as string);
  });
}

async function bootToTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__;
    return Boolean(game?.isBooted);
  });
  await page.waitForTimeout(700);
  await expect.poll(() => activeScenes(page)).toContain('Title');
}

async function bootToLevel(page: Page): Promise<void> {
  await bootToTitle(page);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect(await activeScenes(page)).toContain('LevelSelect');

  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);

  const scenes = await activeScenes(page);
  expect(scenes).toContain('Game');
  expect(scenes).toContain('Hud');
}

test('boots, starts 1-1, and survives movement input', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(350);
  await page.keyboard.press('Space');
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowRight');

  expect(errors, errors.join('\n')).toEqual([]);
});

test('completing 1-1 unlocks 1-2 and Enter starts the next level', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  const result = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return {
      outcome: scene?.result?.outcome ?? null,
      unlocked: save?.unlocked ?? [],
      best: save?.best ?? {},
    };
  });

  expect(result.outcome).toBe('complete');
  expect(result.unlocked).toContain('1-2');
  expect(result.best['1-1']).toBeTruthy();

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id === '1-2';
    },
    null,
    { timeout: 8000 },
  );

  expect(await activeScenes(page)).toContain('Hud');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('Title Settings uses X icon, LevelSelect arrows work across visits, and Level 1-3 completes cleanly', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToTitle(page);

  // Open Settings modal, verify no Back button and X icon closes it.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const title = game.scene.getScene('Title');
    title.openSettings();
  });
  await page.waitForTimeout(150);
  const settingsInfo = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const title = game.scene.getScene('Title');
    const panel = title.settingsPanel;
    const texts = panel.list.filter((c: any) => c.type === 'Text').map((c: any) => c.text);
    const closeCircle = panel.list.find((c: any) => c.type === 'Arc');
    return { visible: panel.visible, texts, hasCloseCircle: Boolean(closeCircle) };
  });
  expect(settingsInfo.visible).toBe(true);
  expect(settingsInfo.texts).toContain('✕');
  expect(settingsInfo.texts).not.toContain('Back');
  expect(settingsInfo.hasCloseCircle).toBe(true);

  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const visibleAfterEsc = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene('Title').settingsPanel.visible;
  });
  expect(visibleAfterEsc).toBe(false);

  // Go to LevelSelect, test ArrowRight / ArrowLeft, return to Title, revisit LevelSelect, test ArrowRight again.
  await page.keyboard.press('Enter');
  await page.waitForTimeout(350);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  const sel1 = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene('LevelSelect').selected;
  });
  expect(sel1).toBe(1);

  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(350);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  const sel2 = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene('LevelSelect').selected;
  });
  expect(sel2).toBe(2);

  // Unlock all, enter 1-3, collect Hilsa, jump high across goal X -> must complete 1-3 (not restart!).
  await page.keyboard.press('u');
  await page.waitForTimeout(350);
  await page.keyboard.press('Digit3');
  await page.waitForTimeout(700);

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const hilsa = scene.groups.pickups.getChildren()[0];
    scene.player.body.reset(hilsa.x, hilsa.y);
  });
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 120);
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  const l3Result = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const texts = scene.children.list
      .filter((c: any) => c.type === 'Text')
      .map((c: any) => c.text);
    return { outcome: scene?.result?.outcome, levelId: scene?.result?.levelId, texts };
  });
  expect(l3Result.outcome).toBe('complete');
  expect(l3Result.levelId).toBe('1-3');
  expect(l3Result.texts.join('\n')).toContain('LEVEL COMPLETE!');
  expect(l3Result.texts.join('\n')).toContain("Gopal's Fishy Business");

  expect(errors, errors.join('\n')).toEqual([]);
});

test('Level 1-5: guards patrol oneways, pause works, Montri encounter & finale victory screen', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToTitle(page);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect(await activeScenes(page)).toContain('LevelSelect');

  // Judge shortcut U unlocks all five playable levels.
  await page.keyboard.press('u');
  await page.waitForTimeout(400);

  const unlockedAfterU = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return save?.unlocked ?? [];
  });
  expect(unlockedAfterU).toEqual(expect.arrayContaining(['1-1', '1-2', '1-3', '1-4', '1-5']));

  // Quick-play card 5 (1-5).
  await page.keyboard.press('Digit5');
  await page.waitForTimeout(700);

  const init = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const guards = scene.groups.enemies.getChildren();
    const upperGuard = guards.find((g: any) => g.y < 360);
    return {
      levelId: scene?.levelDef?.id,
      upperGuardX0: upperGuard?.x ?? null,
      upperGuardY: upperGuard?.y ?? null,
      coinCount: scene.groups.coins.countActive(true),
      npcCount: scene.groups.npcs.countActive(true),
    };
  });
  expect(init.levelId).toBe('1-5');
  expect(init.coinCount).toBe(37);
  expect(init.npcCount).toBe(3);
  expect(init.upperGuardX0).not.toBeNull();

  // Verify the upper-platform guard patrols across its one-way bridge instead of vibrating in place.
  // Sample over the window: net displacement can be ~0 if it turns mid-window.
  const guardXs: number[] = [init.upperGuardX0 ?? 0];
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(150);
    const x = await page.evaluate(() => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const upperGuard = scene.groups.enemies.getChildren().find((g: any) => g.y < 360);
      return upperGuard?.x ?? null;
    });
    if (x !== null) guardXs.push(x);
  }
  expect(Math.max(...guardXs) - Math.min(...guardXs)).toBeGreaterThan(15);

  // Pause & resume.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  expect(await activeScenes(page)).toContain('Pause');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  expect(await activeScenes(page)).not.toContain('Pause');

  // Move to Montri confrontation area and verify encounter triggers.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(77 * 32 + 16, 14 * 32);
  });
  await page.waitForTimeout(250);
  const encounteredCount = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return scene.encounteredNpcs?.size ?? 0;
  });
  expect(encounteredCount).toBeGreaterThanOrEqual(1);

  // Reach the throne goal -> finale ResultScene.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  const finaleResult = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const texts = scene.children.list
      .filter((c: any) => c.type === 'Text')
      .map((c: any) => c.text);
    return { outcome: scene?.result?.outcome, levelId: scene?.result?.levelId, texts };
  });
  expect(finaleResult.outcome).toBe('complete');
  expect(finaleResult.levelId).toBe('1-5');
  expect(finaleResult.texts.join('\n')).toContain('LEVEL COMPLETE!');
  expect(finaleResult.texts.join('\n')).toContain("Gopal's Greatest Trick");
  expect(finaleResult.texts.join('\n')).toContain('So Montri was behind everything!');

  // Press R on ResultScene to test Retry -> Game Over screen via 3 life losses.
  await page.keyboard.press('r');
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Game'),
    null,
    { timeout: 8000 },
  );

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.killPlayer();
  });
  await page.waitForTimeout(950);
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.killPlayer();
  });
  await page.waitForTimeout(950);
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.killPlayer();
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  const gameOverResult = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const texts = scene.children.list
      .filter((c: any) => c.type === 'Text')
      .map((c: any) => c.text);
    return { outcome: scene?.result?.outcome, texts };
  });
  expect(gameOverResult.outcome).toBe('gameover');
  expect(gameOverResult.texts.join('\n')).toContain('GAME OVER');
  expect(gameOverResult.texts.join('\n')).toContain("Gopal's Greatest Trick");

  expect(errors, errors.join('\n')).toEqual([]);
});
